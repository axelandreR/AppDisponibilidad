import { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { LogOut, Plus, Users, Settings, Upload, BarChart3, Key, Shield } from 'lucide-react';
import InstructorTable from '@/components/InstructorTable';
import InstructorModal from '@/components/InstructorModal';
import ConfigurationPanel from '@/components/ConfigurationPanel';
import BulkUploadModal from '@/components/BulkUploadModal';
import DashboardPanel from '@/components/DashboardPanel';
import AdminManagementPanel from '@/components/AdminManagementPanel';
import ChangePasswordModal from '@/components/ChangePasswordModal';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AdminDashboard({ user, onLogout }) {
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editingInstructor, setEditingInstructor] = useState(null);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);

  useEffect(() => {
    loadInstructors();
  }, []);

  const loadInstructors = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/instructors`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInstructors(response.data);
    } catch (error) {
      console.error('Error loading instructors:', error);
      toast.error('Error al cargar instructores');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingInstructor(null);
    setModalOpen(true);
  };

  const handleBulkUpload = () => {
    setBulkModalOpen(true);
  };

  const handleBulkSave = () => {
    setBulkModalOpen(false);
    loadInstructors();
  };

  // Funciones para verificar permisos
  const hasPermission = (permission) => {
    if (user.is_super_admin) return true;
    return user.permissions?.includes(permission);
  };

  const getDefaultTab = () => {
    if (user.is_super_admin) return 'dashboard';
    if (hasPermission('dashboard')) return 'dashboard';
    if (hasPermission('instructors')) return 'instructors';
    if (hasPermission('configuration')) return 'configuration';
    return 'dashboard';
  };

  const handleEdit = (instructor) => {
    setEditingInstructor(instructor);
    setModalOpen(true);
  };

  const handleDelete = async (instructorId) => {
    if (!window.confirm('¿Estás seguro de eliminar este instructor?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/instructors/${instructorId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Instructor eliminado exitosamente');
      loadInstructors();
    } catch (error) {
      console.error('Error deleting instructor:', error);
      toast.error('Error al eliminar instructor');
    }
  };

  const handleSave = async (data) => {
    try {
      const token = localStorage.getItem('token');
      
      if (editingInstructor) {
        await axios.put(
          `${API}/instructors/${editingInstructor.instructor_id}`,
          data,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success('Instructor actualizado exitosamente');
      } else {
        await axios.post(
          `${API}/instructors`,
          data,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success('Instructor creado exitosamente');
      }
      
      setModalOpen(false);
      loadInstructors();
    } catch (error) {
      console.error('Error saving instructor:', error);
      toast.error(error.response?.data?.detail || 'Error al guardar instructor');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50">
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-50 shadow-sm" data-testid="admin-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-800" data-testid="admin-title">Panel de Administración</h1>
                <p className="text-sm text-slate-600" data-testid="admin-name">{user.nombre}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={() => setChangePasswordModalOpen(true)}
                variant="outline"
                className="gap-2 border-purple-200 text-purple-700 hover:bg-purple-50 hover:text-purple-800"
              >
                <Key className="w-4 h-4" />
                Cambiar Contraseña
              </Button>
              <Button 
                onClick={onLogout} 
                data-testid="admin-logout-button"
                variant="outline" 
                className="gap-2 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Cerrar Sesión
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue={getDefaultTab()} className="space-y-6">
          <TabsList className={`grid w-full max-w-3xl ${user.is_super_admin ? 'grid-cols-4' : `grid-cols-${[hasPermission('dashboard'), hasPermission('instructors'), hasPermission('configuration')].filter(Boolean).length}`}`}>
            {hasPermission('dashboard') && (
              <TabsTrigger value="dashboard" data-testid="dashboard-tab">
                <BarChart3 className="w-4 h-4 mr-2" />
                Dashboard
              </TabsTrigger>
            )}
            {hasPermission('instructors') && (
              <TabsTrigger value="instructors" data-testid="instructors-tab">
                <Users className="w-4 h-4 mr-2" />
                Instructores
              </TabsTrigger>
            )}
            {hasPermission('configuration') && (
              <TabsTrigger value="configuration" data-testid="configuration-tab">
                <Settings className="w-4 h-4 mr-2" />
                Configuración
              </TabsTrigger>
            )}
            {user.is_super_admin && (
              <TabsTrigger value="administrators" data-testid="administrators-tab">
                <Shield className="w-4 h-4 mr-2" />
                Administradores
              </TabsTrigger>
            )}
          </TabsList>

          {hasPermission('dashboard') && (
            <TabsContent value="dashboard">
              <DashboardPanel />
            </TabsContent>
          )}

          {hasPermission('instructors') && (
            <TabsContent value="instructors">
            <Card className="shadow-xl border-0 backdrop-blur-sm bg-white/90" data-testid="instructors-card">
              <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-purple-50 to-pink-50">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl font-bold text-slate-800">Gestión de Instructores</CardTitle>
                    <CardDescription className="mt-1 text-slate-600">
                      Administra los instructores del sistema
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      onClick={handleBulkUpload} 
                      data-testid="bulk-upload-button"
                      variant="outline"
                      className="gap-2 hover:bg-purple-50 hover:text-purple-600 hover:border-purple-200"
                    >
                      <Upload className="w-4 h-4" />
                      Carga Masiva
                    </Button>
                    <Button 
                      onClick={handleCreate} 
                      data-testid="create-instructor-button"
                      className="gap-2 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                      <Plus className="w-4 h-4" />
                      Nuevo Instructor
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {loading ? (
                  <div className="text-center py-8 text-slate-600">Cargando instructores...</div>
                ) : (
                  <InstructorTable 
                    instructors={instructors}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>
          )}

          {hasPermission('configuration') && (
            <TabsContent value="configuration">
              <ConfigurationPanel />
            </TabsContent>
          )}

          {user.is_super_admin && (
            <TabsContent value="administrators">
              <AdminManagementPanel currentUser={user} />
            </TabsContent>
          )}
        </Tabs>
      </main>

      <InstructorModal 
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        instructor={editingInstructor}
      />

      <BulkUploadModal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        onSuccess={loadInstructors}
      />

      <ChangePasswordModal
        isOpen={changePasswordModalOpen}
        onClose={() => setChangePasswordModalOpen(false)}
        onSuccess={() => {
          toast.success('Contraseña actualizada exitosamente');
        }}
      />
    </div>
  );
}