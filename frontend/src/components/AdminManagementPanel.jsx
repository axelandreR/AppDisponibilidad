import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Plus, Shield, Trash2, Edit, AlertCircle, CheckCircle, Eye, EyeOff } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminManagementPanel = ({ currentUser }) => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [formData, setFormData] = useState({
    admin_id: '',
    nombre: '',
    email: '',
    password: '',
    permissions: []
  });
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/admins`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAdmins(response.data);
    } catch (error) {
      console.error('Error loading admins:', error);
      if (error.response?.status === 403) {
        toast.error('No tienes permisos para ver los administradores');
      } else {
        toast.error('Error al cargar administradores');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingAdmin(null);
    setFormData({
      admin_id: '',
      nombre: '',
      email: '',
      password: '',
      permissions: ['instructors', 'dashboard', 'configuration']
    });
    setModalOpen(true);
  };

  const handleEdit = (admin) => {
    setEditingAdmin(admin);
    setFormData({
      admin_id: admin.admin_id,
      nombre: admin.nombre,
      email: admin.email,
      password: '', // No prellenamos la contraseña
      permissions: admin.permissions || []
    });
    setModalOpen(true);
  };

  const handlePermissionToggle = (permission) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter(p => p !== permission)
        : [...prev.permissions, permission]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const token = localStorage.getItem('token');
      
      if (editingAdmin) {
        // Actualizar admin existente
        const updateData = {
          nombre: formData.nombre,
          email: formData.email,
          permissions: formData.permissions
        };
        
        await axios.put(
          `${API}/admins/${editingAdmin.admin_id}`,
          updateData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success('Administrador actualizado exitosamente');
      } else {
        // Crear nuevo admin
        await axios.post(
          `${API}/admins`,
          formData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success('Administrador creado exitosamente');
      }
      
      setModalOpen(false);
      loadAdmins();
    } catch (error) {
      console.error('Error saving admin:', error);
      toast.error(error.response?.data?.detail || 'Error al guardar administrador');
    }
  };

  const handleDelete = async (adminId) => {
    if (!window.confirm('¿Estás seguro de eliminar este administrador?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/admins/${adminId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Administrador eliminado exitosamente');
      loadAdmins();
    } catch (error) {
      console.error('Error deleting admin:', error);
      toast.error(error.response?.data?.detail || 'Error al eliminar administrador');
    }
  };

  if (!currentUser.is_super_admin) {
    return (
      <Card className="shadow-xl border-0">
        <CardContent className="p-12 text-center">
          <AlertCircle className="w-16 h-16 mx-auto mb-4 text-yellow-500" />
          <h3 className="text-xl font-bold text-gray-800 mb-2">Acceso Restringido</h3>
          <p className="text-gray-600">
            Solo el super administrador puede gestionar otros administradores.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="shadow-xl border-0">
        <CardContent className="p-12 text-center">
          <div className="text-lg font-medium text-slate-600">Cargando administradores...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="shadow-xl border-0 backdrop-blur-sm bg-white/90">
        <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-purple-50 to-pink-50">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <Shield className="w-6 h-6 text-purple-600" />
                Gestión de Administradores
              </CardTitle>
              <CardDescription className="mt-1 text-slate-600">
                Crear y gestionar cuentas de administrador con permisos personalizados
              </CardDescription>
            </div>
            <Button 
              onClick={handleCreate}
              className="gap-2 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
            >
              <Plus className="w-4 h-4" />
              Nuevo Administrador
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            {admins.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                No hay administradores registrados
              </div>
            ) : (
              admins.map((admin) => (
                <div 
                  key={admin.admin_id}
                  className="border rounded-lg p-4 hover:shadow-md transition-shadow bg-white"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-bold text-lg text-gray-800">{admin.nombre}</h3>
                        {admin.is_super_admin && (
                          <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-semibold rounded-full">
                            Super Admin
                          </span>
                        )}
                        {!admin.activo && (
                          <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
                            Inactivo
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-600 space-y-1">
                        <p><strong>ID:</strong> {admin.admin_id}</p>
                        <p><strong>Email:</strong> {admin.email}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <strong>Permisos:</strong>
                          <div className="flex gap-2">
                            {admin.is_super_admin ? (
                              <span className="px-2 py-1 bg-purple-50 text-purple-700 text-xs rounded">
                                Todos los permisos
                              </span>
                            ) : (
                              admin.permissions?.map(perm => (
                                <span key={perm} className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded">
                                  {perm === 'instructors' ? 'Instructores' : 
                                   perm === 'dashboard' ? 'Dashboard' : 
                                   'Configuración'}
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    {!admin.is_super_admin && (
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleEdit(admin)}
                          variant="outline"
                          size="sm"
                          className="gap-2 border-blue-200 text-blue-700 hover:bg-blue-50"
                        >
                          <Edit className="w-4 h-4" />
                          Editar
                        </Button>
                        <Button
                          onClick={() => handleDelete(admin.admin_id)}
                          variant="outline"
                          size="sm"
                          className="gap-2 border-red-200 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                          Eliminar
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Modal para Crear/Editar Admin */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mr-3">
                  <Shield className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-800">
                    {editingAdmin ? 'Editar Administrador' : 'Nuevo Administrador'}
                  </h2>
                  <p className="text-sm text-gray-500">
                    {editingAdmin ? 'Actualiza los datos del administrador' : 'Crea un nuevo administrador'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {!editingAdmin && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    ID de Administrador
                  </label>
                  <input
                    type="text"
                    value={formData.admin_id}
                    onChange={(e) => setFormData({...formData, admin_id: e.target.value})}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    placeholder="Ej: ADMIN001"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  value={formData.nombre}
                  onChange={(e) => setFormData({...formData, nombre: e.target.value})}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  placeholder="Nombre del administrador"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  placeholder="email@ejemplo.com"
                />
              </div>

              {!editingAdmin && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 pr-12"
                      placeholder="Mínimo 8 caracteres"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Debe contener al menos 8 caracteres, letras y números
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Permisos de Acceso
                </label>
                <div className="space-y-2">
                  <label className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={formData.permissions.includes('instructors')}
                      onChange={() => handlePermissionToggle('instructors')}
                      className="mr-3 w-5 h-5"
                    />
                    <div>
                      <div className="font-medium text-gray-800">Instructores</div>
                      <div className="text-xs text-gray-500">Gestionar instructores y sus datos</div>
                    </div>
                  </label>

                  <label className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={formData.permissions.includes('dashboard')}
                      onChange={() => handlePermissionToggle('dashboard')}
                      className="mr-3 w-5 h-5"
                    />
                    <div>
                      <div className="font-medium text-gray-800">Dashboard</div>
                      <div className="text-xs text-gray-500">Ver estadísticas y reportes</div>
                    </div>
                  </label>

                  <label className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={formData.permissions.includes('configuration')}
                      onChange={() => handlePermissionToggle('configuration')}
                      className="mr-3 w-5 h-5"
                    />
                    <div>
                      <div className="font-medium text-gray-800">Configuración</div>
                      <div className="text-xs text-gray-500">Configurar sistema y periodos</div>
                    </div>
                  </label>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  variant="outline"
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700"
                >
                  {editingAdmin ? 'Actualizar' : 'Crear'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminManagementPanel;
