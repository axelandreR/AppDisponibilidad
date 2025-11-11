import { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { LogOut, Save, Calendar as CalendarIcon, Clock } from 'lucide-react';
import WeeklySchedule from '@/components/WeeklySchedule';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const getISOWeek = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
};

export default function InstructorDashboard({ user, onLogout }) {
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentWeek, setCurrentWeek] = useState(getISOWeek(new Date()));

  useEffect(() => {
    loadAvailability();
  }, [currentWeek]);

  const loadAvailability = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API}/availability/${user.instructor_id}?semana=${currentWeek}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.length > 0) {
        setAvailability(response.data[0]);
      } else {
        // Initialize empty availability
        setAvailability({
          instructor_id: user.instructor_id,
          semana: currentWeek,
          lunes: [],
          martes: [],
          miercoles: [],
          jueves: [],
          viernes: [],
          sabado: [],
          domingo: []
        });
      }
    } catch (error) {
      console.error('Error loading availability:', error);
      toast.error('Error al cargar la disponibilidad');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API}/availability`,
        {
          instructor_id: user.instructor_id,
          semana: currentWeek,
          lunes: availability.lunes,
          martes: availability.martes,
          miercoles: availability.miercoles,
          jueves: availability.jueves,
          viernes: availability.viernes,
          sabado: availability.sabado,
          domingo: availability.domingo
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      toast.success('Disponibilidad guardada exitosamente');
    } catch (error) {
      console.error('Error saving availability:', error);
      toast.error('Error al guardar la disponibilidad');
    } finally {
      setSaving(false);
    }
  };

  const updateDayAvailability = (day, slots) => {
    setAvailability(prev => ({
      ...prev,
      [day]: slots
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="text-lg font-medium text-slate-600">Cargando...</div>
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
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="shadow-xl border-0 backdrop-blur-sm bg-white/90" data-testid="availability-card">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-blue-50 to-indigo-50">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                  <Clock className="w-6 h-6 text-blue-600" />
                  Horario Semanal
                </CardTitle>
                <CardDescription className="mt-1 text-slate-600">
                  Marca los bloques de 30 minutos en los que estás disponible - Semana: {currentWeek}
                </CardDescription>
              </div>
              <Button 
                onClick={handleSave} 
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
            {availability && (
              <WeeklySchedule 
                availability={availability} 
                onUpdate={updateDayAvailability}
              />
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}