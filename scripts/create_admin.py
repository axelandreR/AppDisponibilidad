#!/usr/bin/env python3
"""
Script para crear un usuario administrador inicial
"""
import asyncio
import os
import sys
from pathlib import Path
from motor.motor_asyncio import AsyncIOMotorClient
import bcrypt
from datetime import datetime, timezone
import uuid

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent.parent / 'backend'))

from dotenv import load_dotenv

# Load environment variables
env_path = Path(__file__).parent.parent / 'backend' / '.env'
load_dotenv(env_path)

async def create_admin_user():
    # Connect to MongoDB
    mongo_url = os.environ['MONGO_URL']
    db_name = os.environ['DB_NAME']
    
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    # Check if admin already exists
    existing_admin = await db.instructors.find_one({"instructor_id": "ADMIN001"})
    
    if existing_admin:
        print("⚠️  El administrador ADMIN001 ya existe.")
        client.close()
        return
    
    # Create admin user
    dni = "12345678"  # Default DNI
    hashed_dni = bcrypt.hashpw(dni.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    admin_data = {
        "id": str(uuid.uuid4()),
        "instructor_id": "ADMIN001",
        "dni": hashed_dni,
        "nombre": "Administrador del Sistema",
        "email": "admin@sistema.com",
        "rol": "admin",
        "activo": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.instructors.insert_one(admin_data)
    
    print("✅ Administrador creado exitosamente!")
    print("\nCredenciales de acceso:")
    print(f"  ID: ADMIN001")
    print(f"  DNI: 12345678")
    print("\n⚠️  Por favor, cambia el DNI después del primer inicio de sesión.")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_admin_user())
