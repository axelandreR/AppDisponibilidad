from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr, ValidationError
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import pandas as pd
import io
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 480

security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class Instructor(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    instructor_id: str
    dni: str
    nombre: str
    email: EmailStr
    rol: str = "instructor"
    activo: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class InstructorCreate(BaseModel):
    instructor_id: str
    dni: str
    nombre: str
    email: EmailStr
    rol: str = "instructor"

class InstructorUpdate(BaseModel):
    instructor_id: Optional[str] = None
    dni: Optional[str] = None
    nombre: Optional[str] = None
    email: Optional[EmailStr] = None
    rol: Optional[str] = None
    activo: Optional[bool] = None

class LoginRequest(BaseModel):
    instructor_id: str
    dni: str

class LoginResponse(BaseModel):
    token: str
    instructor: dict

class TimeSlot(BaseModel):
    hora_inicio: str
    hora_fin: str
    disponible: bool = True

class Disponibilidad(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    instructor_id: str
    version: int = 1
    observaciones: Optional[str] = None
    lunes: List[TimeSlot] = Field(default_factory=list)
    martes: List[TimeSlot] = Field(default_factory=list)
    miercoles: List[TimeSlot] = Field(default_factory=list)
    jueves: List[TimeSlot] = Field(default_factory=list)
    viernes: List[TimeSlot] = Field(default_factory=list)
    sabado: List[TimeSlot] = Field(default_factory=list)
    domingo: List[TimeSlot] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DisponibilidadCreate(BaseModel):
    instructor_id: str
    observaciones: Optional[str] = None
    lunes: List[TimeSlot] = Field(default_factory=list)
    martes: List[TimeSlot] = Field(default_factory=list)
    miercoles: List[TimeSlot] = Field(default_factory=list)
    jueves: List[TimeSlot] = Field(default_factory=list)
    viernes: List[TimeSlot] = Field(default_factory=list)
    sabado: List[TimeSlot] = Field(default_factory=list)
    domingo: List[TimeSlot] = Field(default_factory=list)

class ConfiguracionDisponibilidad(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    habilitado: bool = True
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ConfiguracionUpdate(BaseModel):
    habilitado: bool
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        instructor_id: str = payload.get("sub")
        if instructor_id is None:
            raise HTTPException(status_code=401, detail="Token inválido")
        
        instructor = await db.instructors.find_one({"instructor_id": instructor_id}, {"_id": 0})
        if instructor is None:
            raise HTTPException(status_code=401, detail="Instructor no encontrado")
        
        return instructor
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Token inválido")

async def get_current_admin(current_user: dict = Depends(get_current_user)):
    if current_user.get("rol") != "admin":
        raise HTTPException(status_code=403, detail="No tienes permisos de administrador")
    return current_user

# Routes
@api_router.get("/")
async def root():
    return {"message": "Sistema de Disponibilidad de Instructores"}

# Auth endpoints
@api_router.post("/auth/login", response_model=LoginResponse)
async def login(login_data: LoginRequest):
    instructor = await db.instructors.find_one(
        {"instructor_id": login_data.instructor_id},
        {"_id": 0}
    )
    
    if not instructor:
        raise HTTPException(status_code=401, detail="Credenciales inválidas")
    
    if not instructor.get("activo", True):
        raise HTTPException(status_code=401, detail="Instructor inactivo")
    
    if not verify_password(login_data.dni, instructor["dni"]):
        raise HTTPException(status_code=401, detail="Credenciales inválidas")
    
    access_token = create_access_token(data={"sub": instructor["instructor_id"]})
    
    instructor_data = instructor.copy()
    instructor_data.pop("dni", None)
    
    return LoginResponse(token=access_token, instructor=instructor_data)

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    user_data = current_user.copy()
    user_data.pop("dni", None)
    return user_data

# Instructor endpoints (Admin only)
@api_router.get("/instructors", response_model=List[Instructor])
async def get_instructors(current_user: dict = Depends(get_current_admin)):
    instructors = await db.instructors.find({}, {"_id": 0}).to_list(1000)
    
    for instructor in instructors:
        instructor.pop("dni", None)
        if isinstance(instructor.get('created_at'), str):
            instructor['created_at'] = datetime.fromisoformat(instructor['created_at'])
    
    return instructors

@api_router.post("/instructors", response_model=Instructor)
async def create_instructor(instructor_data: InstructorCreate, current_user: dict = Depends(get_current_admin)):
    existing = await db.instructors.find_one({"instructor_id": instructor_data.instructor_id})
    if existing:
        raise HTTPException(status_code=400, detail="El ID de instructor ya existe")
    
    hashed_dni = hash_password(instructor_data.dni)
    
    instructor_dict = instructor_data.model_dump()
    instructor_dict["dni"] = hashed_dni
    
    instructor_obj = Instructor(**instructor_dict)
    
    doc = instructor_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.instructors.insert_one(doc)
    
    response_data = instructor_obj.model_dump()
    response_data.pop("dni", None)
    
    return Instructor(**response_data, dni="****")

@api_router.put("/instructors/{instructor_id}", response_model=Instructor)
async def update_instructor(instructor_id: str, update_data: InstructorUpdate, current_user: dict = Depends(get_current_admin)):
    instructor = await db.instructors.find_one({"instructor_id": instructor_id})
    if not instructor:
        raise HTTPException(status_code=404, detail="Instructor no encontrado")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    if "dni" in update_dict:
        update_dict["dni"] = hash_password(update_dict["dni"])
    
    if update_dict:
        await db.instructors.update_one(
            {"instructor_id": instructor_id},
            {"$set": update_dict}
        )
    
    updated_instructor = await db.instructors.find_one({"instructor_id": instructor_id}, {"_id": 0})
    updated_instructor.pop("dni", None)
    
    if isinstance(updated_instructor.get('created_at'), str):
        updated_instructor['created_at'] = datetime.fromisoformat(updated_instructor['created_at'])
    
    return Instructor(**updated_instructor, dni="****")

@api_router.delete("/instructors/{instructor_id}")
async def delete_instructor(instructor_id: str, current_user: dict = Depends(get_current_admin)):
    result = await db.instructors.delete_one({"instructor_id": instructor_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Instructor no encontrado")
    
    await db.disponibilidad.delete_many({"instructor_id": instructor_id})
    
    return {"message": "Instructor eliminado exitosamente"}

@api_router.post("/instructors/bulk-upload")
async def bulk_upload_instructors(file: UploadFile = File(...), current_user: dict = Depends(get_current_admin)):
    if not file.filename.endswith(('.xlsx', '.xls', '.csv')):
        raise HTTPException(status_code=400, detail="Formato de archivo no soportado. Use Excel (.xlsx, .xls) o CSV")
    
    try:
        contents = await file.read()
        
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(contents))
        else:
            df = pd.read_excel(io.BytesIO(contents))
        
        required_columns = ['instructor_id', 'dni', 'nombre', 'email', 'rol']
        missing_columns = [col for col in required_columns if col not in df.columns]
        
        if missing_columns:
            raise HTTPException(
                status_code=400,
                detail=f"Columnas faltantes: {', '.join(missing_columns)}"
            )
        
        success_count = 0
        errors = []
        
        for index, row in df.iterrows():
            try:
                if pd.isna(row['instructor_id']) or pd.isna(row['dni']) or pd.isna(row['nombre']) or pd.isna(row['email']):
                    errors.append(f"Fila {index + 2}: Datos incompletos")
                    continue
                
                existing = await db.instructors.find_one({"instructor_id": str(row['instructor_id'])})
                if existing:
                    errors.append(f"Fila {index + 2}: El ID {row['instructor_id']} ya existe")
                    continue
                
                instructor_data = {
                    "instructor_id": str(row['instructor_id']),
                    "dni": hash_password(str(row['dni'])),
                    "nombre": str(row['nombre']),
                    "email": str(row['email']),
                    "rol": str(row['rol']) if not pd.isna(row['rol']) else "instructor",
                    "activo": True,
                    "id": str(uuid.uuid4()),
                    "created_at": datetime.now(timezone.utc).isoformat()
                }
                
                await db.instructors.insert_one(instructor_data)
                success_count += 1
                
            except Exception as e:
                errors.append(f"Fila {index + 2}: {str(e)}")
        
        return {
            "success": success_count,
            "errors": errors,
            "total": len(df)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error procesando archivo: {str(e)}")

# Configuration endpoints (Admin only)
@api_router.get("/configuracion/disponibilidad")
async def get_configuracion():
    config = await db.configuracion.find_one({}, {"_id": 0})
    
    if not config:
        default_config = ConfiguracionDisponibilidad()
        doc = default_config.model_dump()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.configuracion.insert_one(doc)
        return default_config
    
    if isinstance(config.get('updated_at'), str):
        config['updated_at'] = datetime.fromisoformat(config['updated_at'])
    
    return config

@api_router.put("/configuracion/disponibilidad")
async def update_configuracion(config_data: ConfiguracionUpdate, current_user: dict = Depends(get_current_admin)):
    config_dict = config_data.model_dump()
    config_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.configuracion.delete_many({})
    
    new_config = ConfiguracionDisponibilidad(**config_dict)
    doc = new_config.model_dump()
    doc['updated_at'] = config_dict['updated_at']
    
    await db.configuracion.insert_one(doc)
    
    return new_config

# Availability endpoints
@api_router.get("/availability/{instructor_id}")
async def get_availability(instructor_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["rol"] != "admin" and current_user["instructor_id"] != instructor_id:
        raise HTTPException(status_code=403, detail="No autorizado")
    
    disponibilidad = await db.disponibilidad.find(
        {"instructor_id": instructor_id},
        {"_id": 0}
    ).sort("version", -1).to_list(100)
    
    for disp in disponibilidad:
        if isinstance(disp.get('created_at'), str):
            disp['created_at'] = datetime.fromisoformat(disp['created_at'])
        if isinstance(disp.get('updated_at'), str):
            disp['updated_at'] = datetime.fromisoformat(disp['updated_at'])
    
    return disponibilidad

@api_router.post("/availability", response_model=Disponibilidad)
async def create_availability(disp_data: DisponibilidadCreate, current_user: dict = Depends(get_current_user)):
    if current_user["rol"] != "admin" and current_user["instructor_id"] != disp_data.instructor_id:
        raise HTTPException(status_code=403, detail="No autorizado")
    
    latest = await db.disponibilidad.find_one(
        {"instructor_id": disp_data.instructor_id},
        {"_id": 0},
        sort=[("version", -1)]
    )
    
    version = (latest.get("version", 0) + 1) if latest else 1
    
    disp_dict = disp_data.model_dump()
    disp_dict["version"] = version
    
    disp_obj = Disponibilidad(**disp_dict)
    
    doc = disp_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.disponibilidad.insert_one(doc)
    
    return disp_obj

@api_router.get("/availability/{instructor_id}/download-excel")
async def download_availability_excel(instructor_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["rol"] != "admin" and current_user["instructor_id"] != instructor_id:
        raise HTTPException(status_code=403, detail="No autorizado")
    
    # Obtener la última disponibilidad
    latest = await db.disponibilidad.find_one(
        {"instructor_id": instructor_id},
        {"_id": 0},
        sort=[("version", -1)]
    )
    
    if not latest:
        raise HTTPException(status_code=404, detail="No se encontró disponibilidad")
    
    # Crear Excel
    wb = Workbook()
    ws = wb.active
    ws.title = "Disponibilidad"
    
    # Estilos
    header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFF", size=12)
    available_fill = PatternFill(start_color="70AD47", end_color="70AD47", fill_type="solid")
    border = Border(
        left=Side(style='thin'),
        right=Side(style='thin'),
        top=Side(style='thin'),
        bottom=Side(style='thin')
    )
    
    # Información del instructor
    instructor = await db.instructors.find_one({"instructor_id": instructor_id}, {"_id": 0})
    ws['A1'] = "DISPONIBILIDAD HORARIA"
    ws['A1'].font = Font(bold=True, size=14)
    ws['A2'] = f"Instructor: {instructor.get('nombre', 'N/A')}"
    ws['A3'] = f"ID: {instructor_id}"
    ws['A4'] = f"Versión: {latest.get('version', 1)}"
    ws['A5'] = f"Fecha: {datetime.now().strftime('%d/%m/%Y')}"
    
    if latest.get('observaciones'):
        ws['A6'] = f"Observaciones: {latest['observaciones']}"
    
    # Encabezados
    start_row = 8
    days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
    day_keys = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']
    
    for col, day in enumerate(days, start=1):
        cell = ws.cell(row=start_row, column=col)
        cell.value = day
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal='center', vertical='center')
        cell.border = border
    
    # Obtener todos los horarios
    all_slots = set()
    for day_key in day_keys:
        slots = latest.get(day_key, [])
        for slot in slots:
            all_slots.add(slot['hora_inicio'])
    
    sorted_slots = sorted(list(all_slots))
    
    # Llenar datos
    for row_idx, time_slot in enumerate(sorted_slots, start=start_row + 1):
        for col_idx, day_key in enumerate(day_keys, start=1):
            cell = ws.cell(row=row_idx, column=col_idx)
            slots = latest.get(day_key, [])
            
            has_slot = any(s['hora_inicio'] == time_slot for s in slots)
            
            if has_slot:
                slot_data = next(s for s in slots if s['hora_inicio'] == time_slot)
                cell.value = f"{slot_data['hora_inicio']} - {slot_data['hora_fin']}"
                cell.fill = available_fill
                cell.font = Font(bold=True, color="FFFFFF")
            else:
                cell.value = ""
            
            cell.alignment = Alignment(horizontal='center', vertical='center')
            cell.border = border
    
    # Ajustar ancho de columnas
    for col in range(1, 8):
        ws.column_dimensions[chr(64 + col)].width = 20
    
    # Guardar en buffer
    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    
    filename = f"disponibilidad_{instructor_id}_v{latest.get('version', 1)}.xlsx"
    
    return Response(
        content=output.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@api_router.get("/availability/all/list")
async def get_all_availability(current_user: dict = Depends(get_current_admin)):
    disponibilidad = await db.disponibilidad.find({}, {"_id": 0}).to_list(1000)
    
    for disp in disponibilidad:
        if isinstance(disp.get('created_at'), str):
            disp['created_at'] = datetime.fromisoformat(disp['created_at'])
        if isinstance(disp.get('updated_at'), str):
            disp['updated_at'] = datetime.fromisoformat(disp['updated_at'])
    
    return disponibilidad

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()