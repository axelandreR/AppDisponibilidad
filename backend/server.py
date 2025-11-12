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
    email_personal: Optional[str] = None  # Email personal para reseteo de contraseña
    rol: str = "instructor"
    activo: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class InstructorCreate(BaseModel):
    instructor_id: str
    dni: str
    nombre: str
    email: EmailStr
    email_personal: Optional[str] = None
    rol: str = "instructor"

class InstructorUpdate(BaseModel):
    instructor_id: Optional[str] = None
    dni: Optional[str] = None
    nombre: Optional[str] = None
    email: Optional[EmailStr] = None
    email_personal: Optional[str] = None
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
    periodo_academico: Optional[str] = None
    inicio_periodo: Optional[str] = None
    fin_periodo: Optional[str] = None
    habilitado: bool = True
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ConfiguracionUpdate(BaseModel):
    periodo_academico: Optional[str] = None
    inicio_periodo: Optional[str] = None
    fin_periodo: Optional[str] = None
    habilitado: bool
    fecha_inicio: Optional[str] = None
    fecha_fin: Optional[str] = None

# Admin Models
class Admin(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    admin_id: str
    password: str  # Hashed password
    nombre: str
    email: EmailStr
    rol: str = "admin"
    permissions: List[str] = Field(default_factory=lambda: ["instructors", "dashboard", "configuration"])  # Permisos: instructors, dashboard, configuration
    is_super_admin: bool = False  # Solo super admin puede crear otros admins
    activo: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AdminCreate(BaseModel):
    admin_id: str
    password: str
    nombre: str
    email: EmailStr
    permissions: List[str] = Field(default_factory=lambda: ["instructors", "dashboard", "configuration"])

class AdminUpdate(BaseModel):
    admin_id: Optional[str] = None
    nombre: Optional[str] = None
    email: Optional[EmailStr] = None
    permissions: Optional[List[str]] = None
    activo: Optional[bool] = None

# Password Management Models
class ForgotPasswordRequest(BaseModel):
    instructor_id: str
    email_personal: EmailStr  # Email personal del instructor

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str
    confirm_password: str

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_password: str

class PasswordResetToken(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str  # instructor_id o admin_id
    user_type: str  # "instructor" o "admin"
    token: str
    email: str
    expires_at: datetime
    used: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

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
        user_id: str = payload.get("sub")
        user_type: str = payload.get("user_type", "instructor")  # Por defecto instructor para compatibilidad
        
        if user_id is None:
            raise HTTPException(status_code=401, detail="Token inválido")
        
        # Buscar usuario según tipo
        if user_type == "admin":
            user = await db.admins.find_one({"admin_id": user_id}, {"_id": 0})
            if user is None:
                raise HTTPException(status_code=401, detail="Administrador no encontrado")
        else:
            # Buscar en instructors (mantener compatibilidad con tokens antiguos)
            user = await db.instructors.find_one({"instructor_id": user_id}, {"_id": 0})
            if user is None:
                raise HTTPException(status_code=401, detail="Usuario no encontrado")
        
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Token inválido")

async def get_current_admin(current_user: dict = Depends(get_current_user)):
    if current_user.get("rol") != "admin":
        raise HTTPException(status_code=403, detail="No tienes permisos de administrador")
    return current_user

async def verify_admin_permission(current_admin: dict, required_permission: str):
    """Verifica si el administrador tiene el permiso requerido"""
    if current_admin.get("is_super_admin"):
        return True
    
    permissions = current_admin.get("permissions", [])
    if required_permission not in permissions:
        raise HTTPException(
            status_code=403, 
            detail=f"No tienes permiso para acceder a {required_permission}"
        )
    return True

def validate_password_strength(password: str):
    """Valida que la contraseña tenga al menos 8 caracteres, letras y números"""
    if len(password) < 8:
        raise HTTPException(
            status_code=400,
            detail="La contraseña debe tener al menos 8 caracteres"
        )
    
    has_letter = any(c.isalpha() for c in password)
    has_digit = any(c.isdigit() for c in password)
    
    if not (has_letter and has_digit):
        raise HTTPException(
            status_code=400,
            detail="La contraseña debe contener letras y números"
        )
    
    return True

def calculate_hours_from_slots(slots):
    """Calcula el total de horas a partir de los slots de tiempo"""
    total_minutes = len(slots) * 30
    return total_minutes / 60

def calculate_total_hours_week(disponibilidad):
    """Calcula el total de horas de disponibilidad en una semana"""
    days = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']
    total_hours = 0
    for day in days:
        slots = disponibilidad.get(day, [])
        total_hours += calculate_hours_from_slots(slots)
    return total_hours

def count_days_with_availability(disponibilidad):
    """Cuenta cuántos días tienen disponibilidad"""
    days = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']
    count = 0
    for day in days:
        slots = disponibilidad.get(day, [])
        if len(slots) > 0:
            count += 1
    return count

def generate_reset_token(user_id: str, email: str, user_type: str = "instructor"):
    """Genera un token JWT para reseteo de contraseña"""
    expires = datetime.now(timezone.utc) + timedelta(hours=24)
    token_data = {
        "sub": user_id,
        "email": email,
        "user_type": user_type,
        "exp": expires,
        "type": "password_reset"
    }
    token = jwt.encode(token_data, SECRET_KEY, algorithm=ALGORITHM)
    return token, expires

async def send_password_reset_email(recipient_email: str, recipient_name: str, reset_token: str):
    """
    Envía email de reseteo de contraseña usando SMTP
    PLACEHOLDER: Configure las credenciales SMTP en el archivo .env
    
    Variables requeridas en .env:
    SMTP_HOST=smtp.office365.com (o smtp.gmail.com, etc)
    SMTP_PORT=587
    SMTP_USERNAME=tu-email@dominio.com
    SMTP_PASSWORD=tu-contraseña-de-aplicación
    FRONTEND_URL=https://tu-dominio.com
    """
    import smtplib
    from email.mime.text import MIMEText
    from email.mime.multipart import MIMEMultipart
    
    # Obtener configuración del .env
    smtp_host = os.environ.get('SMTP_HOST', 'smtp.office365.com')
    smtp_port = int(os.environ.get('SMTP_PORT', '587'))
    smtp_username = os.environ.get('SMTP_USERNAME', '')
    smtp_password = os.environ.get('SMTP_PASSWORD', '')
    frontend_url = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
    
    # Si no hay credenciales configuradas, solo registrar el intento
    if not smtp_username or not smtp_password:
        logging.warning(f"SMTP no configurado. Token de reseteo generado para {recipient_email}: {reset_token}")
        logging.warning(f"Link de reseteo: {frontend_url}/reset-password?token={reset_token}")
        return True
    
    try:
        # Crear mensaje
        message = MIMEMultipart("alternative")
        message["Subject"] = "Reseteo de Contraseña - Sistema de Disponibilidad"
        message["From"] = smtp_username
        message["To"] = recipient_email
        
        reset_link = f"{frontend_url}/reset-password?token={reset_token}"
        
        # Versión HTML del email
        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; max-width: 600px; margin: 0 auto;">
                <div style="background-color: #0078d4; padding: 20px; text-align: center;">
                    <h2 style="color: white; margin: 0;">Reseteo de Contraseña</h2>
                </div>
                <div style="padding: 20px; background-color: #f9f9f9;">
                    <p>Hola {recipient_name},</p>
                    <p>Has solicitado resetear tu contraseña. Haz clic en el botón de abajo para crear una nueva contraseña:</p>
                    <p style="text-align: center; margin: 30px 0;">
                        <a href="{reset_link}" 
                           style="background-color: #0078d4; color: white; padding: 12px 30px; 
                                  text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                            Resetear Contraseña
                        </a>
                    </p>
                    <p><strong>Este enlace expirará en 24 horas.</strong></p>
                    <p>Si no solicitaste este cambio, por favor ignora este correo y tu contraseña permanecerá sin cambios.</p>
                    <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
                    <p style="font-size: 12px; color: #666;">
                        Este es un mensaje automático, por favor no respondas a este correo.
                    </p>
                </div>
            </body>
        </html>
        """
        
        # Versión texto plano
        text_body = f"""
Hola {recipient_name},

Has solicitado resetear tu contraseña. Usa el siguiente enlace para crear una nueva contraseña:

{reset_link}

Este enlace expirará en 24 horas.

Si no solicitaste este cambio, por favor ignora este correo y tu contraseña permanecerá sin cambios.
        """
        
        message.attach(MIMEText(text_body, "plain"))
        message.attach(MIMEText(html_body, "html"))
        
        # Enviar email
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(smtp_username, smtp_password)
            server.sendmail(smtp_username, [recipient_email], message.as_string())
        
        logging.info(f"Email de reseteo enviado exitosamente a {recipient_email}")
        return True
        
    except Exception as e:
        logging.error(f"Error enviando email a {recipient_email}: {str(e)}")
        return False

# Routes
@api_router.get("/")
async def root():
    return {"message": "Sistema de Disponibilidad de Instructores"}

# Auth endpoints
@api_router.post("/auth/login", response_model=LoginResponse)
async def login(login_data: LoginRequest):
    # Intentar login como instructor primero
    instructor = await db.instructors.find_one(
        {"instructor_id": login_data.instructor_id},
        {"_id": 0}
    )
    
    if instructor:
        if not instructor.get("activo", True):
            raise HTTPException(status_code=401, detail="Cuenta inactiva")
        
        if not verify_password(login_data.dni, instructor["dni"]):
            raise HTTPException(status_code=401, detail="Credenciales inválidas")
        
        access_token = create_access_token(data={
            "sub": instructor["instructor_id"],
            "user_type": "instructor"
        })
        
        instructor_data = instructor.copy()
        instructor_data.pop("dni", None)
        
        return LoginResponse(token=access_token, instructor=instructor_data)
    
    # Si no es instructor, intentar como admin
    admin = await db.admins.find_one(
        {"admin_id": login_data.instructor_id},
        {"_id": 0}
    )
    
    if admin:
        if not admin.get("activo", True):
            raise HTTPException(status_code=401, detail="Cuenta inactiva")
        
        if not verify_password(login_data.dni, admin["password"]):
            raise HTTPException(status_code=401, detail="Credenciales inválidas")
        
        access_token = create_access_token(data={
            "sub": admin["admin_id"],
            "user_type": "admin"
        })
        
        admin_data = admin.copy()
        admin_data.pop("password", None)
        
        return LoginResponse(token=access_token, instructor=admin_data)
    
    # Si no se encontró en ninguna colección
    raise HTTPException(status_code=401, detail="Credenciales inválidas")

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    user_data = current_user.copy()
    user_data.pop("dni", None)
    if user_data.get("rol") == "admin":
        user_data.pop("password", None)
    return user_data

# Password Management Endpoints
@api_router.post("/auth/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    """
    Solicitud de reseteo de contraseña para instructores.
    El instructor debe proporcionar su ID y email personal.
    """
    try:
        # Buscar instructor
        instructor = await db.instructors.find_one(
            {"instructor_id": request.instructor_id},
            {"_id": 0}
        )
        
        if not instructor:
            # Por seguridad, siempre devolver el mismo mensaje
            return {
                "message": "Si los datos son correctos, recibirás un correo con instrucciones para resetear tu contraseña.",
                "status": "pending"
            }
        
        # Actualizar email personal si no existe
        if not instructor.get("email_personal"):
            await db.instructors.update_one(
                {"instructor_id": request.instructor_id},
                {"$set": {"email_personal": request.email_personal}}
            )
        
        # Generar token de reseteo
        reset_token, expires_at = generate_reset_token(
            instructor["instructor_id"],
            request.email_personal,
            "instructor"
        )
        
        # Guardar token en la base de datos
        token_doc = {
            "id": str(uuid.uuid4()),
            "user_id": instructor["instructor_id"],
            "user_type": "instructor",
            "token": reset_token,
            "email": request.email_personal,
            "expires_at": expires_at.isoformat(),
            "used": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.password_reset_tokens.insert_one(token_doc)
        
        # Enviar email
        await send_password_reset_email(
            recipient_email=request.email_personal,
            recipient_name=instructor.get("nombre", "Instructor"),
            reset_token=reset_token
        )
        
        return {
            "message": "Si los datos son correctos, recibirás un correo con instrucciones para resetear tu contraseña.",
            "status": "pending"
        }
        
    except Exception as e:
        logging.error(f"Error en forgot_password: {str(e)}")
        return {
            "message": "Si los datos son correctos, recibirás un correo con instrucciones para resetear tu contraseña.",
            "status": "pending"
        }

@api_router.post("/auth/reset-password")
async def reset_password(request: ResetPasswordRequest):
    """
    Resetear contraseña usando el token recibido por email
    """
    try:
        # Verificar que las contraseñas coincidan
        if request.new_password != request.confirm_password:
            raise HTTPException(
                status_code=400,
                detail="Las contraseñas no coinciden"
            )
        
        # Validar fortaleza de la contraseña
        validate_password_strength(request.new_password)
        
        # Decodificar y verificar token
        try:
            payload = jwt.decode(request.token, SECRET_KEY, algorithms=[ALGORITHM])
            user_id = payload.get("sub")
            user_type = payload.get("user_type")
            token_type = payload.get("type")
            
            if token_type != "password_reset":
                raise HTTPException(status_code=400, detail="Token inválido")
            
        except jwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=401,
                detail="El token ha expirado. Por favor solicita un nuevo reseteo de contraseña."
            )
        except jwt.JWTError:
            raise HTTPException(
                status_code=401,
                detail="Token inválido"
            )
        
        # Verificar que el token no haya sido usado
        token_record = await db.password_reset_tokens.find_one({
            "token": request.token,
            "user_id": user_id,
            "used": False
        })
        
        if not token_record:
            raise HTTPException(
                status_code=400,
                detail="Token inválido o ya utilizado"
            )
        
        # Hash de la nueva contraseña
        hashed_password = hash_password(request.new_password)
        
        # Actualizar contraseña según el tipo de usuario
        if user_type == "instructor":
            result = await db.instructors.update_one(
                {"instructor_id": user_id},
                {"$set": {"dni": hashed_password}}
            )
        elif user_type == "admin":
            result = await db.admins.update_one(
                {"admin_id": user_id},
                {"$set": {"password": hashed_password}}
            )
        else:
            raise HTTPException(status_code=400, detail="Tipo de usuario inválido")
        
        if result.modified_count == 0:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        
        # Marcar token como usado
        await db.password_reset_tokens.update_one(
            {"token": request.token},
            {"$set": {"used": True}}
        )
        
        return {
            "message": "Contraseña actualizada exitosamente. Ya puedes iniciar sesión con tu nueva contraseña.",
            "status": "success"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error en reset_password: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="Error al resetear la contraseña"
        )

@api_router.post("/auth/change-password")
async def change_password(request: ChangePasswordRequest, current_user: dict = Depends(get_current_user)):
    """
    Cambiar contraseña para usuarios autenticados (instructores y admins)
    """
    try:
        # Verificar que las contraseñas nuevas coincidan
        if request.new_password != request.confirm_password:
            raise HTTPException(
                status_code=400,
                detail="Las contraseñas nuevas no coinciden"
            )
        
        # Validar fortaleza de la nueva contraseña
        validate_password_strength(request.new_password)
        
        user_rol = current_user.get("rol")
        
        if user_rol == "instructor":
            # Verificar contraseña actual del instructor
            instructor = await db.instructors.find_one(
                {"instructor_id": current_user["instructor_id"]},
                {"_id": 0}
            )
            
            if not instructor:
                raise HTTPException(status_code=404, detail="Instructor no encontrado")
            
            if not verify_password(request.current_password, instructor["dni"]):
                raise HTTPException(
                    status_code=400,
                    detail="La contraseña actual es incorrecta"
                )
            
            # Actualizar contraseña
            hashed_password = hash_password(request.new_password)
            await db.instructors.update_one(
                {"instructor_id": current_user["instructor_id"]},
                {"$set": {"dni": hashed_password}}
            )
            
        elif user_rol == "admin":
            # Verificar contraseña actual del admin
            admin = await db.admins.find_one(
                {"admin_id": current_user["admin_id"]},
                {"_id": 0}
            )
            
            if not admin:
                raise HTTPException(status_code=404, detail="Administrador no encontrado")
            
            if not verify_password(request.current_password, admin["password"]):
                raise HTTPException(
                    status_code=400,
                    detail="La contraseña actual es incorrecta"
                )
            
            # Actualizar contraseña
            hashed_password = hash_password(request.new_password)
            await db.admins.update_one(
                {"admin_id": current_user["admin_id"]},
                {"$set": {"password": hashed_password}}
            )
        else:
            raise HTTPException(status_code=400, detail="Tipo de usuario inválido")
        
        return {
            "message": "Contraseña actualizada exitosamente",
            "status": "success"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error en change_password: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="Error al cambiar la contraseña"
        )

# Instructor endpoints (Admin only)
@api_router.get("/instructors")
async def get_instructors(current_user: dict = Depends(get_current_admin)):
    # Verificar permiso de instructores
    await verify_admin_permission(current_user, "instructors")
    
    instructors = await db.instructors.find({}, {"_id": 0}).to_list(1000)
    
    for instructor in instructors:
        instructor.pop("dni", None)
        if isinstance(instructor.get('created_at'), str):
            instructor['created_at'] = datetime.fromisoformat(instructor['created_at'])
    
    return instructors

@api_router.post("/instructors", response_model=Instructor)
async def create_instructor(instructor_data: InstructorCreate, current_user: dict = Depends(get_current_admin)):
    # Verificar permiso de instructores
    await verify_admin_permission(current_user, "instructors")
    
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
    # Verificar permiso de instructores
    await verify_admin_permission(current_user, "instructors")
    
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
    # Verificar permiso de instructores
    await verify_admin_permission(current_user, "instructors")
    
    result = await db.instructors.delete_one({"instructor_id": instructor_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Instructor no encontrado")
    
    await db.disponibilidad.delete_many({"instructor_id": instructor_id})
    
    return {"message": "Instructor eliminado exitosamente"}

@api_router.post("/instructors/bulk-upload")
async def bulk_upload_instructors(file: UploadFile = File(...), current_user: dict = Depends(get_current_admin)):
    # Verificar permiso de instructores
    await verify_admin_permission(current_user, "instructors")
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

# Dashboard endpoints
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_admin)):
    # Verificar permiso de dashboard
    await verify_admin_permission(current_user, "dashboard")
    
    # Get all instructors
    instructors = await db.instructors.find({"rol": "instructor"}, {"_id": 0}).to_list(1000)
    
    stats_list = []
    instructors_with_availability = 0
    instructors_without_availability = 0
    
    for instructor in instructors:
        # Get latest availability
        latest_disp = await db.disponibilidad.find_one(
            {"instructor_id": instructor["instructor_id"]},
            {"_id": 0},
            sort=[("version", -1)]
        )
        
        # Count total versions
        total_versions = await db.disponibilidad.count_documents(
            {"instructor_id": instructor["instructor_id"]}
        )
        
        if latest_disp:
            instructors_with_availability += 1
            total_hours = calculate_total_hours_week(latest_disp)
            days_count = count_days_with_availability(latest_disp)
            
            stats_list.append({
                "instructor_id": instructor["instructor_id"],
                "nombre": instructor["nombre"],
                "has_availability": True,
                "total_versions": total_versions,
                "last_update": latest_disp.get("updated_at"),
                "total_hours_week": round(total_hours, 2),
                "days_with_availability": days_count
            })
        else:
            instructors_without_availability += 1
            stats_list.append({
                "instructor_id": instructor["instructor_id"],
                "nombre": instructor["nombre"],
                "has_availability": False,
                "total_versions": 0,
                "last_update": None,
                "total_hours_week": 0,
                "days_with_availability": 0
            })
    
    # Sort by total_hours_week to get instructors with least availability
    stats_list_sorted = sorted(stats_list, key=lambda x: x['total_hours_week'])
    least_availability = [s for s in stats_list_sorted if s['has_availability']][:10]
    
    return {
        "summary": {
            "total_instructors": len(instructors),
            "with_availability": instructors_with_availability,
            "without_availability": instructors_without_availability
        },
        "instructors_list": stats_list,
        "least_availability_top10": least_availability
    }

@api_router.get("/dashboard/consolidated-excel")
async def download_consolidated_excel(current_user: dict = Depends(get_current_admin)):
    # Verificar permiso de dashboard
    await verify_admin_permission(current_user, "dashboard")
    
    # Get config for period info
    config = await db.configuracion.find_one({}, {"_id": 0})
    periodo = config.get('periodo_academico', 'N/A') if config else 'N/A'
    
    # Get all instructors
    all_instructors = await db.instructors.find({"rol": "instructor"}, {"_id": 0}).to_list(1000)
    
    # Create Excel
    wb = Workbook()
    ws = wb.active
    ws.title = "Disponibilidad Consolidada"
    
    # Styles
    header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFF", size=11)
    na_fill = PatternFill(start_color="E0E0E0", end_color="E0E0E0", fill_type="solid")
    border = Border(
        left=Side(style='thin'),
        right=Side(style='thin'),
        top=Side(style='thin'),
        bottom=Side(style='thin')
    )
    
    # Headers
    headers = ['PERIODO', 'ID', 'APELLIDOS Y NOMBRES', 'DIA', 'INICIO DISPONIBILIDAD', 'FIN DISPONIBILIDAD', 'OBSERVACION']
    for col, header in enumerate(headers, start=1):
        cell = ws.cell(row=1, column=col)
        cell.value = header
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal='center', vertical='center')
        cell.border = border
    
    # Data
    row_idx = 2
    days_map = {
        'lunes': 'LUNES',
        'martes': 'MARTES',
        'miercoles': 'MIÉRCOLES',
        'jueves': 'JUEVES',
        'viernes': 'VIERNES',
        'sabado': 'SÁBADO',
        'domingo': 'DOMINGO'
    }
    
    for instructor in all_instructors:
        instructor_id = instructor['instructor_id']
        nombre = instructor.get('nombre', 'N/A')
        
        # Get only the latest version (with check verde)
        latest_disp = await db.disponibilidad.find_one(
            {"instructor_id": instructor_id},
            {"_id": 0},
            sort=[("version", -1)]
        )
        
        if not latest_disp:
            # Instructor sin disponibilidad - agregar una fila con N/A
            ws.cell(row=row_idx, column=1).value = periodo
            ws.cell(row=row_idx, column=2).value = instructor_id
            ws.cell(row=row_idx, column=3).value = nombre
            ws.cell(row=row_idx, column=4).value = 'N/A'
            ws.cell(row=row_idx, column=5).value = 'N/A'
            ws.cell(row=row_idx, column=6).value = 'N/A'
            ws.cell(row=row_idx, column=7).value = 'N/A'
            
            for col in range(1, 8):
                cell = ws.cell(row=row_idx, column=col)
                cell.border = border
                cell.fill = na_fill
                cell.alignment = Alignment(vertical='center')
            
            row_idx += 1
            continue
        
        observacion = latest_disp.get('observaciones', '')
        has_data = False
        
        # Process each day
        for day_key, day_label in days_map.items():
            slots = latest_disp.get(day_key, [])
            
            if len(slots) == 0:
                continue
            
            has_data = True
            
            # Group consecutive slots
            sorted_slots = sorted(slots, key=lambda x: x['hora_inicio'])
            ranges = []
            current_range = [sorted_slots[0]]
            
            for i in range(1, len(sorted_slots)):
                if sorted_slots[i - 1]['hora_fin'] == sorted_slots[i]['hora_inicio']:
                    current_range.append(sorted_slots[i])
                else:
                    ranges.append(current_range)
                    current_range = [sorted_slots[i]]
            ranges.append(current_range)
            
            # Write each range as a row
            for range_slots in ranges:
                ws.cell(row=row_idx, column=1).value = periodo
                ws.cell(row=row_idx, column=2).value = instructor_id
                ws.cell(row=row_idx, column=3).value = nombre
                ws.cell(row=row_idx, column=4).value = day_label
                ws.cell(row=row_idx, column=5).value = range_slots[0]['hora_inicio']
                ws.cell(row=row_idx, column=6).value = range_slots[-1]['hora_fin']
                ws.cell(row=row_idx, column=7).value = observacion
                
                for col in range(1, 8):
                    ws.cell(row=row_idx, column=col).border = border
                    ws.cell(row=row_idx, column=col).alignment = Alignment(vertical='center')
                
                row_idx += 1
        
        # Si el instructor tiene disponibilidad pero sin horarios marcados
        if not has_data and latest_disp:
            ws.cell(row=row_idx, column=1).value = periodo
            ws.cell(row=row_idx, column=2).value = instructor_id
            ws.cell(row=row_idx, column=3).value = nombre
            ws.cell(row=row_idx, column=4).value = 'N/A'
            ws.cell(row=row_idx, column=5).value = 'N/A'
            ws.cell(row=row_idx, column=6).value = 'N/A'
            ws.cell(row=row_idx, column=7).value = observacion if observacion else 'N/A'
            
            for col in range(1, 8):
                cell = ws.cell(row=row_idx, column=col)
                cell.border = border
                cell.alignment = Alignment(vertical='center')
            
            row_idx += 1
    
    # Adjust column widths
    ws.column_dimensions['A'].width = 20
    ws.column_dimensions['B'].width = 15
    ws.column_dimensions['C'].width = 35
    ws.column_dimensions['D'].width = 15
    ws.column_dimensions['E'].width = 22
    ws.column_dimensions['F'].width = 22
    ws.column_dimensions['G'].width = 50
    
    # Save to buffer
    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    
    filename = f"disponibilidad_consolidada_{periodo}.xlsx"
    
    return Response(
        content=output.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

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
    # Verificar permiso de configuración
    await verify_admin_permission(current_user, "configuration")
    
    config_dict = config_data.model_dump()
    config_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.configuracion.delete_many({})
    
    new_config = ConfiguracionDisponibilidad(**config_dict)
    doc = new_config.model_dump()
    doc['updated_at'] = config_dict['updated_at']
    
    await db.configuracion.insert_one(doc)
    
    return new_config

# Admin Management Endpoints (RBAC - Role Based Access Control)
@api_router.get("/admins")
async def get_admins(current_user: dict = Depends(get_current_admin)):
    """Obtener lista de administradores. Solo super admin puede ver todos."""
    if not current_user.get("is_super_admin"):
        raise HTTPException(
            status_code=403,
            detail="Solo el super administrador puede ver la lista de administradores"
        )
    
    admins = await db.admins.find({}, {"_id": 0}).to_list(1000)
    
    # No enviar las contraseñas
    for admin in admins:
        admin.pop("password", None)
        if isinstance(admin.get('created_at'), str):
            admin['created_at'] = datetime.fromisoformat(admin['created_at'])
    
    return admins

@api_router.post("/admins", response_model=Admin)
async def create_admin(admin_data: AdminCreate, current_user: dict = Depends(get_current_admin)):
    """Crear nuevo administrador. Solo super admin puede crear admins."""
    if not current_user.get("is_super_admin"):
        raise HTTPException(
            status_code=403,
            detail="Solo el super administrador puede crear otros administradores"
        )
    
    # Verificar que no exista el admin_id
    existing = await db.admins.find_one({"admin_id": admin_data.admin_id})
    if existing:
        raise HTTPException(status_code=400, detail="El ID de administrador ya existe")
    
    # Validar fortaleza de contraseña
    validate_password_strength(admin_data.password)
    
    # Hash de la contraseña
    hashed_password = hash_password(admin_data.password)
    
    # Crear admin
    admin_dict = admin_data.model_dump()
    admin_dict["password"] = hashed_password
    admin_dict["is_super_admin"] = False  # Los admins creados nunca son super admins
    
    admin_obj = Admin(**admin_dict)
    
    doc = admin_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.admins.insert_one(doc)
    
    # Respuesta sin contraseña
    response_data = admin_obj.model_dump()
    response_data.pop("password", None)
    
    return Admin(**response_data, password="****")

@api_router.put("/admins/{admin_id}", response_model=Admin)
async def update_admin(admin_id: str, update_data: AdminUpdate, current_user: dict = Depends(get_current_admin)):
    """Actualizar administrador. Solo super admin puede actualizar otros admins."""
    if not current_user.get("is_super_admin"):
        raise HTTPException(
            status_code=403,
            detail="Solo el super administrador puede actualizar otros administradores"
        )
    
    admin = await db.admins.find_one({"admin_id": admin_id})
    if not admin:
        raise HTTPException(status_code=404, detail="Administrador no encontrado")
    
    # No permitir modificar super admin
    if admin.get("is_super_admin"):
        raise HTTPException(
            status_code=400,
            detail="No se puede modificar al super administrador"
        )
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    if update_dict:
        await db.admins.update_one(
            {"admin_id": admin_id},
            {"$set": update_dict}
        )
    
    updated_admin = await db.admins.find_one({"admin_id": admin_id}, {"_id": 0})
    updated_admin.pop("password", None)
    
    if isinstance(updated_admin.get('created_at'), str):
        updated_admin['created_at'] = datetime.fromisoformat(updated_admin['created_at'])
    
    return Admin(**updated_admin, password="****")

@api_router.delete("/admins/{admin_id}")
async def delete_admin(admin_id: str, current_user: dict = Depends(get_current_admin)):
    """Eliminar administrador. Solo super admin puede eliminar admins."""
    if not current_user.get("is_super_admin"):
        raise HTTPException(
            status_code=403,
            detail="Solo el super administrador puede eliminar administradores"
        )
    
    admin = await db.admins.find_one({"admin_id": admin_id})
    if not admin:
        raise HTTPException(status_code=404, detail="Administrador no encontrado")
    
    # No permitir eliminar super admin
    if admin.get("is_super_admin"):
        raise HTTPException(
            status_code=400,
            detail="No se puede eliminar al super administrador"
        )
    
    result = await db.admins.delete_one({"admin_id": admin_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Administrador no encontrado")
    
    return {"message": "Administrador eliminado exitosamente"}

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
    
    latest = await db.disponibilidad.find_one(
        {"instructor_id": instructor_id},
        {"_id": 0},
        sort=[("version", -1)]
    )
    
    if not latest:
        raise HTTPException(status_code=404, detail="No se encontró disponibilidad")
    
    wb = Workbook()
    ws = wb.active
    ws.title = "Disponibilidad"
    
    header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFF", size=12)
    available_fill = PatternFill(start_color="70AD47", end_color="70AD47", fill_type="solid")
    border = Border(
        left=Side(style='thin'),
        right=Side(style='thin'),
        top=Side(style='thin'),
        bottom=Side(style='thin')
    )
    
    instructor = await db.instructors.find_one({"instructor_id": instructor_id}, {"_id": 0})
    ws['A1'] = "DISPONIBILIDAD HORARIA"
    ws['A1'].font = Font(bold=True, size=14)
    ws['A2'] = f"Instructor: {instructor.get('nombre', 'N/A')}"
    ws['A3'] = f"ID: {instructor_id}"
    ws['A4'] = f"Versión: {latest.get('version', 1)}"
    ws['A5'] = f"Fecha: {datetime.now().strftime('%d/%m/%Y')}"
    
    if latest.get('observaciones'):
        ws['A6'] = f"Observaciones: {latest['observaciones']}"
    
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
    
    all_slots = set()
    for day_key in day_keys:
        slots = latest.get(day_key, [])
        for slot in slots:
            all_slots.add(slot['hora_inicio'])
    
    sorted_slots = sorted(list(all_slots))
    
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
    
    for col in range(1, 8):
        ws.column_dimensions[chr(64 + col)].width = 20
    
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