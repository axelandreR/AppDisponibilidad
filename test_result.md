#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

user_problem_statement: |
  Implementar sistema de gestión de contraseñas y control de acceso basado en roles (RBAC) para administradores.
  
  Características requeridas:
  1. Password Management:
     - Agregar campo "email_personal" a instructores para reseteo de contraseña
     - Implementar "Forgot Password" en login (envío de email a correo personal del instructor)
     - Implementar "Reset Password" usando token enviado por email
     - Implementar "Change Password" dentro de la aplicación para instructores y admins
     - Validación de contraseña: mínimo 8 caracteres, mix de letras y números
     
  2. Role-Based Access Control (RBAC):
     - Crear modelo de Admin con permisos configurables
     - Permitir a super admin crear otros administradores con permisos limitados
     - Permisos disponibles: "instructors", "dashboard", "configuration"
     - Super admin tiene todos los permisos sin restricciones
     - Verificar permisos en cada endpoint de admin

backend:
  - task: "Agregar campo email_personal al modelo Instructor"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Agregado campo email_personal (Optional[str]) al modelo Instructor, InstructorCreate e InstructorUpdate"

  - task: "Crear modelos Admin, AdminCreate, AdminUpdate"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Creados modelos Admin con campos: admin_id, password, nombre, email, permissions (lista), is_super_admin (bool). Incluye AdminCreate y AdminUpdate"

  - task: "Crear modelos para Password Management"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Creados modelos ForgotPasswordRequest, ResetPasswordRequest, ChangePasswordRequest, PasswordResetToken"

  - task: "Implementar función validate_password_strength"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Función que valida mínimo 8 caracteres y que contenga letras y números"

  - task: "Implementar función verify_admin_permission"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Función que verifica si un admin tiene el permiso requerido. Super admin siempre tiene acceso"

  - task: "Implementar funciones generate_reset_token y send_password_reset_email"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "generate_reset_token crea JWT con expiración de 24h. send_password_reset_email usa SMTP con placeholders (requiere configuración en .env para funcionar)"

  - task: "Endpoint POST /api/auth/forgot-password"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Recibe instructor_id y email_personal. Actualiza email_personal en DB si no existe. Genera token y envía email"

  - task: "Endpoint POST /api/auth/reset-password"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Valida token JWT, verifica que no haya sido usado, actualiza contraseña (instructor o admin) y marca token como usado"

  - task: "Endpoint POST /api/auth/change-password"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Para usuarios autenticados (instructores y admins). Verifica contraseña actual, valida nueva y actualiza"

  - task: "Modificar endpoint POST /api/auth/login para soportar admins"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Login modificado para intentar primero como instructor, luego como admin. Token incluye user_type"

  - task: "Modificar función get_current_user para soportar admins"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "get_current_user ahora busca en colección admins o instructors según user_type en el token JWT"

  - task: "Endpoints de gestión de admins (GET, POST, PUT, DELETE /api/admins)"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Endpoints para CRUD de admins. Solo super admin puede gestionar otros admins. No se puede modificar/eliminar super admin"

  - task: "Agregar verificación de permisos en endpoints de instructores"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Agregada llamada a verify_admin_permission('instructors') en endpoints GET, POST, PUT, DELETE /api/instructors"

  - task: "Agregar verificación de permisos en endpoints de dashboard"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Agregada llamada a verify_admin_permission('dashboard') en endpoints /api/dashboard/stats y /api/dashboard/consolidated-excel"

  - task: "Agregar verificación de permisos en endpoint de configuración"
    implemented: true
    working: "NA"
    file: "/app/backend/server.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Agregada llamada a verify_admin_permission('configuration') en endpoint PUT /api/configuracion/disponibilidad"

  - task: "Script para crear super administrador inicial"
    implemented: true
    working: "NA"
    file: "/app/scripts/create_super_admin.py"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Script Python para crear el primer super admin. Solicita datos interactivamente y valida contraseña"

  - task: "Actualizar .env con variables SMTP"
    implemented: true
    working: "NA"
    file: "/app/backend/.env"
    stuck_count: 0
    priority: "medium"
    needs_retesting: false
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Agregadas variables SMTP_HOST, SMTP_PORT, SMTP_USERNAME, SMTP_PASSWORD, FRONTEND_URL como placeholders comentados"

frontend:
  - task: "Crear página ForgotPassword.jsx"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/pages/ForgotPassword.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Implementada página completa con formulario de solicitud de reseteo, validación y estado de éxito"

  - task: "Crear página ResetPassword.jsx"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/pages/ResetPassword.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Implementada página para resetear contraseña con token. Lee token de query params, valida contraseñas y muestra success"

  - task: "Crear componente ChangePasswordModal.jsx"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/components/ChangePasswordModal.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Implementado modal para cambiar contraseña. Valida contraseña actual, nueva contraseña y confirma cambio"

  - task: "Agregar link 'Forgot Password' en LoginPage.jsx"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/pages/Login.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Agregado enlace '¿Olvidaste tu contraseña?' en página de login que navega a /forgot-password"

  - task: "Crear componente AdminManagementPanel.jsx"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/components/AdminManagementPanel.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Implementado panel completo para gestionar admins. Solo visible para super admin. Incluye CRUD con modal y permisos checkboxes"

  - task: "Modificar AdminDashboard.jsx para incluir pestaña de Administradores"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/pages/AdminDashboard.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Agregada pestaña Administradores que muestra AdminManagementPanel. Solo visible si user.is_super_admin es true"

  - task: "Implementar ocultamiento de tabs según permisos en AdminDashboard"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/pages/AdminDashboard.jsx"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Implementadas funciones hasPermission y getDefaultTab. Tabs se ocultan según user.permissions array"

  - task: "Agregar botón/opción 'Change Password' en header/menú"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/pages/InstructorDashboard.jsx y AdminDashboard.jsx"
    stuck_count: 0
    priority: "medium"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Agregado botón 'Cambiar Contraseña' en header de ambos dashboards que abre ChangePasswordModal"

  - task: "Actualizar App.js con rutas de forgot-password y reset-password"
    implemented: true
    working: "NA"
    file: "/app/frontend/src/App.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: true
    status_history:
        - working: "NA"
          agent: "main"
          comment: "Agregadas rutas /forgot-password y /reset-password con componentes correspondientes"

metadata:
  created_by: "main_agent"
  version: "1.0"
  test_sequence: 0
  run_ui: false

test_plan:
  current_focus:
    - "Endpoint POST /api/auth/forgot-password"
    - "Endpoint POST /api/auth/reset-password"
    - "Endpoint POST /api/auth/change-password"
    - "Endpoint POST /api/auth/login (con admins)"
    - "Endpoints de gestión de admins"
    - "Verificación de permisos en endpoints existentes"
  stuck_tasks: []
  test_all: false
  test_priority: "high_first"

agent_communication:
  - agent: "main"
    message: |
      ✅ IMPLEMENTACIÓN COMPLETA - Backend y Frontend
      
      Backend:
      1. Password Management: forgot, reset, change endpoints ✅
      2. RBAC: modelo Admin con permisos configurables ✅
      3. Login unificado para instructors y admins ✅
      4. Endpoints CRUD de admins con verificación is_super_admin ✅
      5. Middleware de permisos en todos endpoints de admin ✅
      6. Script create_super_admin.py ✅
      7. Configuración SMTP con placeholders ✅
      
      Frontend:
      1. ForgotPassword.jsx - página completa con flujo ✅
      2. ResetPassword.jsx - página con validación de token ✅
      3. ChangePasswordModal.jsx - modal para cambiar contraseña ✅
      4. AdminManagementPanel.jsx - panel CRUD de admins ✅
      5. Login con enlace "Forgot Password" ✅
      6. AdminDashboard con pestaña Administradores ✅
      7. RBAC en frontend: ocultamiento de tabs según permisos ✅
      8. Botones "Cambiar Contraseña" en ambos dashboards ✅
      9. Rutas /forgot-password y /reset-password en App.js ✅
      
      Archivos adicionales:
      - CONFIGURACION.md con instrucciones completas ✅
      
      Listo para testing:
      - Testing de backend necesario
      - Testing de frontend end-to-end necesario
      
      Nota: Emails no se enviarán hasta configurar SMTP en .env