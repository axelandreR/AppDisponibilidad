"""
Script para crear el super administrador inicial
Ejecutar este script UNA SOLA VEZ para crear la cuenta del super administrador
"""
import asyncio
import os
import sys
from pathlib import Path
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
import bcrypt
import uuid
from datetime import datetime, timezone

# Agregar el directorio backend al path
backend_dir = Path(__file__).parent.parent / "backend"
sys.path.append(str(backend_dir))

# Cargar variables de entorno
env_path = backend_dir / '.env'
load_dotenv(env_path)

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

async def create_super_admin():
    # Conectar a MongoDB
    mongo_url = os.environ['MONGO_URL']
    db_name = os.environ['DB_NAME']
    
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    try:
        # Verificar si ya existe un super admin
        existing_super_admin = await db.admins.find_one({"is_super_admin": True})
        
        if existing_super_admin:
            print("❌ Ya existe un super administrador en la base de datos.")
            print(f"   Admin ID: {existing_super_admin.get('admin_id')}")
            print(f"   Nombre: {existing_super_admin.get('nombre')}")
            return
        
        # Datos del super admin
        print("\n=== Crear Super Administrador ===\n")
        admin_id = input("Ingrese el ID del super admin (ej: ADMIN001): ").strip()
        nombre = input("Ingrese el nombre completo: ").strip()
        email = input("Ingrese el email: ").strip()
        password = input("Ingrese la contraseña (mín. 8 caracteres, letras y números): ").strip()
        
        # Validar datos
        if not admin_id or not nombre or not email or not password:
            print("❌ Todos los campos son obligatorios")
            return
        
        if len(password) < 8:
            print("❌ La contraseña debe tener al menos 8 caracteres")
            return
        
        has_letter = any(c.isalpha() for c in password)
        has_digit = any(c.isdigit() for c in password)
        
        if not (has_letter and has_digit):
            print("❌ La contraseña debe contener letras y números")
            return
        
        # Verificar que no exista el admin_id
        existing = await db.admins.find_one({"admin_id": admin_id})
        if existing:
            print(f"❌ El admin_id '{admin_id}' ya existe")
            return
        
        # Hash de la contraseña
        hashed_password = hash_password(password)
        
        # Crear super admin
        super_admin = {
            "id": str(uuid.uuid4()),
            "admin_id": admin_id,
            "password": hashed_password,
            "nombre": nombre,
            "email": email,
            "rol": "admin",
            "permissions": ["instructors", "dashboard", "configuration"],
            "is_super_admin": True,
            "activo": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        # Insertar en la base de datos
        await db.admins.insert_one(super_admin)
        
        print("\n✅ Super administrador creado exitosamente!")
        print(f"\n   Admin ID: {admin_id}")
        print(f"   Nombre: {nombre}")
        print(f"   Email: {email}")
        print(f"\n⚠️  Guarda estas credenciales en un lugar seguro.")
        print(f"   El super admin puede crear otros administradores desde la aplicación.\n")
        
    except Exception as e:
        print(f"❌ Error al crear el super admin: {str(e)}")
    
    finally:
        client.close()

if __name__ == "__main__":
    asyncio.run(create_super_admin())
