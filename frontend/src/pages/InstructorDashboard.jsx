import { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { LogOut, Save, Calendar as CalendarIcon, Clock, Upload, History, Key } from 'lucide-react';
import WeeklySchedule from '@/components/WeeklySchedule';
import AvailabilityHistory from '@/components/AvailabilityHistory';
import ObservationsModal from '@/components/ObservationsModal';
import ChangePasswordModal from '@/components/ChangePasswordModal';
import { Alert, AlertDescription } from '@/components/ui/alert';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function InstructorDashboard({ user, onLogout }) {
  const [availabilityHistory, setAvailabilityHistory] = useState([]);
  const [currentAvailability, setCurrentAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [config, setConfig] = useState(null);
  const [observationsModalOpen, setObservationsModalOpen] = useState(false);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);

  useEffect(() => {
    loadAvailability();
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const response = await axios.get(`${API}/configuracion/disponibilidad`);
      setConfig(response.data);
    } catch (error) {
      console.error('Error loading config:', error);
    }
  };

  const loadAvailability = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API}/availability/${user.instructor_id}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setAvailabilityHistory(response.data);
    } catch (error) {
      console.error('Error loading availability:', error);
      toast.error('Error al cargar la disponibilidad');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (observations) => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API}/availability`,
        {
          instructor_id: user.instructor_id,
          observaciones: observations,
          lunes: currentAvailability.lunes,
          martes: currentAvailability.martes,
          miercoles: currentAvailability.miercoles,
          jueves: currentAvailability.jueves,
          viernes: currentAvailability.viernes,
          sabado: currentAvailability.sabado,
          domingo: currentAvailability.domingo
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      toast.success('Disponibilidad guardada exitosamente');
      setShowSchedule(false);
      setObservationsModalOpen(false);
      loadAvailability();
    } catch (error) {
      console.error('Error saving availability:', error);
      toast.error('Error al guardar la disponibilidad');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = () => {
    setObservationsModalOpen(true);
  };

  const handleCancel = () => {
    const confirmed = window.confirm('Se perderán los cambios realizados. ¿Desea salir de todos modos?');
    if (confirmed) {
      setShowSchedule(false);
    }
  };

  const updateDayAvailability = (day, slots) => {
    setCurrentAvailability(prev => ({
      ...prev,
      [day]: slots
    }));
  };

  const handleUploadClick = () => {
    // Si hay historial, cargar la última disponibilidad
    if (availabilityHistory.length > 0) {
      const latestAvailability = availabilityHistory[0];
      setCurrentAvailability({
        instructor_id: user.instructor_id,
        lunes: latestAvailability.lunes || [],
        martes: latestAvailability.martes || [],
        miercoles: latestAvailability.miercoles || [],
        jueves: latestAvailability.jueves || [],
        viernes: latestAvailability.viernes || [],
        sabado: latestAvailability.sabado || [],
        domingo: latestAvailability.domingo || []
      });
    } else {
      // Si no hay historial, empezar vacío
      setCurrentAvailability({
        instructor_id: user.instructor_id,
        lunes: [],
        martes: [],
        miercoles: [],
        jueves: [],
        viernes: [],
        sabado: [],
        domingo: []
      });
    }
    setShowSchedule(true);
  };

  const isButtonEnabled = () => {
    if (!config) return false;
    if (!config.habilitado) return false;
    
    if (config.fecha_inicio && config.fecha_fin) {
      const now = new Date();
      const inicio = new Date(config.fecha_inicio);
      const fin = new Date(config.fecha_fin);
      return now >= inicio && now <= fin;
    }
    
    return config.habilitado;
  };

  const getButtonText = () => {
    return availabilityHistory.length === 0 ? 'SUBIR DISPONIBILIDAD' : 'ACTUALIZAR DISPONIBILIDAD';
  };

  const getDisabledMessage = () => {
    if (!config) return '';
    if (!config.habilitado) return 'La carga de disponibilidad está deshabilitada';
    if (config.fecha_inicio && config.fecha_fin) {
      const now = new Date();
      const inicio = new Date(config.fecha_inicio);
      const fin = new Date(config.fecha_fin);
      if (now < inicio) {
        return `La carga estará disponible desde ${new Date(config.fecha_inicio).toLocaleDateString('es-ES')}`;
      }
      if (now > fin) {
        return 'El periodo de carga ha finalizado';
      }
    }
    return '';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="text-lg font-medium text-slate-600">Cargando...</div>
      </div>
    );
  }

  if (showSchedule) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-50 shadow-sm" data-testid="instructor-header">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                  <CalendarIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-slate-800" data-testid="dashboard-title">
                    {availabilityHistory.length === 0 ? 'Cargar Disponibilidad' : 'Actualizar Disponibilidad'}
                  </h1>
                  <p className="text-sm text-slate-600" data-testid="user-name">{user.nombre}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={handleCancel} 
                  data-testid="cancel-button"
                  variant="outline" 
                  className="gap-2"
                >
                  Cancelar
                </Button>
                <Button 
                  onClick={onLogout} 
                  data-testid="logout-button"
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
          {availabilityHistory.length > 0 && (
            <Alert className="mb-6 border-blue-200 bg-blue-50" data-testid="update-info-alert">
              <AlertDescription className="text-blue-800">
                📝 Estás actualizando tu disponibilidad. Los datos mostrados corresponden a tu última versión guardada.
              </AlertDescription>
            </Alert>
          )}
          
          <Card className="shadow-xl border-0 backdrop-blur-sm bg-white/90" data-testid="availability-card">
            <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <Clock className="w-6 h-6 text-blue-600" />
                    Horario Semanal
                  </CardTitle>
                  <CardDescription className="mt-1 text-slate-600">
                    Marca los bloques de 30 minutos en los que estás disponible
                  </CardDescription>
                </div>
                <Button 
                  onClick={handleSaveClick} 
                  data-testid="save-availability-button"
                  disabled={saving}
                  className="gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Guardando...' : 'Guardar Disponibilidad'}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              {currentAvailability && (
                <WeeklySchedule 
                  availability={currentAvailability} 
                  onUpdate={updateDayAvailability}
                />
              )}
            </CardContent>
          </Card>
        </main>

        <ObservationsModal
          open={observationsModalOpen}
          onClose={() => setObservationsModalOpen(false)}
          onSave={handleSave}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-50 shadow-sm" data-testid="instructor-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <CalendarIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-800" data-testid="dashboard-title">Mi Disponibilidad</h1>
                <p className="text-sm text-slate-600" data-testid="user-name">{user.nombre}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={() => setChangePasswordModalOpen(true)}
                variant="outline"
                className="gap-2 border-blue-200 text-blue-700 hover:bg-blue-50 hover:text-blue-800"
              >
                <Key className="w-4 h-4" />
                Cambiar Contraseña
              </Button>
              <Button 
                onClick={onLogout} 
              data-testid="logout-button"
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Información del Periodo Académico */}
        {config && config.periodo_academico && (
          <Card className="shadow-xl border-0 backdrop-blur-sm bg-gradient-to-r from-blue-50 to-indigo-50" data-testid="period-info-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                  <CalendarIcon className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-slate-800 text-lg">Periodo Académico: {config.periodo_academico}</h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Duración del periodo: {new Date(config.inicio_periodo).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })} - {new Date(config.fin_periodo).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="shadow-xl border-0 backdrop-blur-sm bg-white/90" data-testid="upload-card">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-xl font-bold text-slate-800">Cargar Disponibilidad</CardTitle>
            <CardDescription>
              {availabilityHistory.length === 0 
                ? 'Aún no has subido tu disponibilidad' 
                : `Tienes ${availabilityHistory.length} versión${availabilityHistory.length > 1 ? 'es' : ''} de disponibilidad`}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            {!isButtonEnabled() && (
              <Alert className="mb-4 border-amber-200 bg-amber-50" data-testid="disabled-alert">
                <AlertDescription className="text-amber-800">
                  {getDisabledMessage()}
                </AlertDescription>
              </Alert>
            )}
            <Button 
              onClick={handleUploadClick}
              data-testid="upload-availability-button"
              disabled={!isButtonEnabled()}
              className="w-full sm:w-auto gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload className="w-5 h-5" />
              {getButtonText()}
            </Button>
          </CardContent>
        </Card>

        {availabilityHistory.length > 0 && (
          <Card className="shadow-xl border-0 backdrop-blur-sm bg-white/90" data-testid="history-card">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <History className="w-5 h-5 text-blue-600" />
                Historial de Disponibilidades
              </CardTitle>
              <CardDescription>
                Visualiza tus disponibilidades anteriores
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <AvailabilityHistory history={availabilityHistory} />
            </CardContent>
          </Card>
        )}
      </main>

      <ObservationsModal
        open={observationsModalOpen}
        onClose={() => setObservationsModalOpen(false)}
        onSave={handleSave}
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