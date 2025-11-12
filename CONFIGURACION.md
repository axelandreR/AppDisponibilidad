# Configuración del Sistema de Gestión de Contraseñas y RBAC

## 1. Crear el Super Administrador

El sistema requiere que se cree un super administrador antes de poder utilizarlo. Este super admin tendrá todos los permisos y podrá crear otros administradores con permisos limitados.

### Ejecutar el script de creación:

```bash
cd /app
python scripts/create_super_admin.py
```

El script te pedirá los siguientes datos:
- **Admin ID**: Identificador único (ej: ADMIN001)
- **Nombre completo**: Nombre del super administrador
- **Email**: Correo electrónico
- **Contraseña**: Mínimo 8 caracteres, debe contener letras y números

**Importante**: Guarda estas credenciales en un lugar seguro. El super admin puede crear otros administradores desde la interfaz web.

---

## 2. Configurar el Envío de Emails (SMTP)

El sistema envía emails para el reseteo de contraseñas. Para habilitar esta funcionalidad, debes configurar las credenciales SMTP.

### Opción 1: Microsoft 365 / Outlook (Recomendado)

1. Abre el archivo `/app/backend/.env`
2. Descomenta y configura las siguientes variables:

```env
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_USERNAME=tu-email@tudominio.com
SMTP_PASSWORD=tu-contraseña-de-aplicación
FRONTEND_URL=http://localhost:3000
```

### Opción 2: Gmail

1. Abre el archivo `/app/backend/.env`
2. Configura con estas variables:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=tu-email@gmail.com
SMTP_PASSWORD=tu-contraseña-de-aplicación-de-google
FRONTEND_URL=http://localhost:3000
```

**Nota**: Para Gmail, necesitas generar una "Contraseña de aplicación" desde la configuración de seguridad de tu cuenta Google.

### Opción 3: Otro Proveedor SMTP

Consulta la documentación de tu proveedor de correo para obtener los valores correctos de `SMTP_HOST`, `SMTP_PORT`, y las credenciales.

### Reiniciar el Backend

Después de configurar el `.env`, reinicia el backend para que los cambios surtan efecto:

```bash
sudo supervisorctl restart backend
```

---

## 3. Uso del Sistema

### Login de Administradores

Los administradores pueden iniciar sesión con:
- **ID de Administrador**: El ID que configuraste (ej: ADMIN001)
- **Contraseña**: La contraseña que estableciste

### Gestión de Permisos

El super administrador puede crear otros administradores con permisos específicos:

- **Instructores**: Permite crear, editar y eliminar instructores
- **Dashboard**: Permite ver estadísticas y descargar reportes consolidados
- **Configuración**: Permite configurar el periodo académico y habilitar/deshabilitar la carga de disponibilidad

### Reseteo de Contraseña para Instructores

Los instructores deben:
1. Hacer clic en "¿Olvidaste tu contraseña?" en la página de login
2. Ingresar su ID de instructor y su correo personal
3. Revisar su correo personal para recibir el enlace de reseteo
4. El enlace expira en 24 horas

### Cambiar Contraseña (Usuarios Autenticados)

Tanto instructores como administradores pueden cambiar su contraseña desde dentro de la aplicación:
1. Hacer clic en el botón "Cambiar Contraseña" en el header
2. Ingresar la contraseña actual
3. Ingresar la nueva contraseña (mínimo 8 caracteres, letras y números)
4. Confirmar la nueva contraseña

---

## 4. Solución de Problemas

### Los emails no se están enviando

1. Verifica que las credenciales SMTP en el `.env` sean correctas
2. Verifica que hayas reiniciado el backend después de modificar el `.env`
3. Revisa los logs del backend para ver mensajes de error:
   ```bash
   tail -f /var/log/supervisor/backend.err.log
   ```
4. Si no tienes configurado SMTP, los enlaces de reseteo se mostrarán en los logs del backend

### No puedo crear administradores

Solo el super administrador puede crear, editar y eliminar otros administradores. Verifica que hayas iniciado sesión con la cuenta de super admin.

### Un administrador no puede ver ciertas pestañas

Esto es normal. Los administradores solo ven las pestañas para las que tienen permisos. Si necesitas cambiar los permisos, el super admin debe editar la cuenta del administrador.

---

## 5. Seguridad

- **Nunca compartas las credenciales del super administrador**
- **Cambia la contraseña del super admin periódicamente**
- **Usa contraseñas seguras (mínimo 8 caracteres, mezcla de letras y números)**
- **Revisa regularmente los permisos de los administradores**
- **Desactiva cuentas de administradores que ya no necesiten acceso**

---

## 6. Variables de Entorno Completas

Aquí está la lista completa de variables que puedes configurar en `/app/backend/.env`:

```env
# Base de datos
MONGO_URL="mongodb://localhost:27017"
DB_NAME="test_database"

# CORS
CORS_ORIGINS="*"

# JWT
JWT_SECRET_KEY="your-secret-key-change-in-production"

# SMTP (Descomenta y configura para habilitar emails)
# SMTP_HOST=smtp.office365.com
# SMTP_PORT=587
# SMTP_USERNAME=tu-email@dominio.com
# SMTP_PASSWORD=tu-contraseña-de-aplicación
# FRONTEND_URL=http://localhost:3000
```

---

## Contacto y Soporte

Si tienes problemas con la configuración, revisa:
1. Los logs del backend: `/var/log/supervisor/backend.err.log`
2. Los logs del frontend: `/var/log/supervisor/frontend.err.log`
3. La documentación de tu proveedor de correo para configuración SMTP
