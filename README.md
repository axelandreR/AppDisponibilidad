# Sistema de Disponibilidad de Instructores

Aplicación web para gestionar la disponibilidad semanal de instructores en bloques de 30 minutos.

## 🚀 Características

### Autenticación
- Login con ID de instructor y DNI (contraseña)
- Sistema de roles: **Administrador** e **Instructor**
- Tokens JWT con expiración de 8 horas

### Panel de Administración
- ✅ CRUD completo de instructores
- ✅ Asignación de roles (admin/instructor)
- ✅ Activar/desactivar instructores
- ✅ Gestión de credenciales

### Dashboard de Instructor
- ✅ Calendario semanal interactivo
- ✅ Bloques de 30 minutos (6:00 AM - 10:00 PM)
- ✅ Selección de disponibilidad por día
- ✅ Funciones: Seleccionar todo / Limpiar todo
- ✅ Persistencia de datos en MongoDB

## 🔧 Tecnologías

**Backend:**
- FastAPI (Python)
- MongoDB con Motor (async)
- JWT para autenticación
- Bcrypt para hashing de contraseñas

**Frontend:**
- React 19
- React Router v7
- Shadcn/UI components
- Tailwind CSS
- Axios
- Sonner (toasts)

## 📋 Credenciales de Acceso

### Administrador por defecto:
```
ID: ADMIN001
DNI: 12345678
```

**⚠️ Importante:** Cambia estas credenciales después del primer inicio de sesión.

## 🏃 Cómo usar

### 1. Iniciar sesión como Administrador
- Accede con las credenciales por defecto
- Navega al panel de administración

### 2. Crear Instructores
- Click en "Nuevo Instructor"
- Completa: ID, Nombre, Email, DNI
- El DNI será la contraseña del instructor

### 3. Gestionar Disponibilidad (como Instructor)
- Inicia sesión con tu ID y DNI
- Selecciona el día de la semana
- Click en los bloques horarios disponibles
- Guarda la disponibilidad

## 🎨 Interfaz

- **Diseño moderno** con gradientes sutiles
- **Colores profesionales**: azul/índigo para instructores, púrpura/rosa para admin
- **Responsive**: adaptable a móviles y tablets
- **Animaciones suaves** en interacciones
- **Feedback visual** con toasts

## 📡 API Endpoints

### Autenticación
- `POST /api/auth/login` - Iniciar sesión
- `GET /api/auth/me` - Obtener usuario actual

### Instructores (Admin only)
- `GET /api/instructors` - Listar instructores
- `POST /api/instructors` - Crear instructor
- `PUT /api/instructors/{id}` - Actualizar instructor
- `DELETE /api/instructors/{id}` - Eliminar instructor

### Disponibilidad
- `GET /api/availability/{instructor_id}` - Obtener disponibilidad
- `POST /api/availability` - Crear/actualizar disponibilidad
- `GET /api/availability/all/list` - Listar todas (Admin only)

## 🔮 Próximas Funcionalidades

- [ ] Exportar disponibilidad a Excel/CSV
- [ ] Integración con SharePoint
- [ ] Visualización de estadísticas
- [ ] Copiar disponibilidad entre semanas
- [ ] Notificaciones por email

## 🛠️ Comandos Útiles

### Crear administrador adicional
```bash
python /app/scripts/create_admin.py
```

### Verificar logs del backend
```bash
tail -f /var/log/supervisor/backend.err.log
```

### Reiniciar servicios
```bash
sudo supervisorctl restart backend
sudo supervisorctl restart frontend
```

---

**Versión:** 1.0.0  
**Desarrollado con:** Emergent AI
