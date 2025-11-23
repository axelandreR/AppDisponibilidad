import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Calendar, Lock, User } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [instructorId, setInstructorId] = useState('');
  const [dni, setDni] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/auth/login`, {
        instructor_id: instructorId,
        dni: dni
      });

      toast.success('¡Inicio de sesión exitoso!');
      onLogin(response.data.instructor, response.data.token);
    } catch (error) {
      console.error('Login error:', error);
      toast.error(error.response?.data?.detail || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8" data-testid="login-header">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl mb-4 shadow-lg">
            <Calendar className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-slate-800 mb-2">Sistema de Disponibilidad</h1>
          <p className="text-slate-600">Gestión de horarios para instructores</p>
        </div>

        <Card className="shadow-xl border-0 backdrop-blur-sm bg-white/80" data-testid="login-card">
          <CardHeader className="space-y-1 pb-6">
            <CardTitle className="text-2xl font-bold text-slate-800">Iniciar Sesión</CardTitle>
            <CardDescription className="text-slate-600">
              Ingresa tu ID de instructor y DNI para continuar
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5" data-testid="login-form">
              <div className="space-y-2">
                <Label htmlFor="instructor-id" className="text-slate-700 font-medium">
                  ID de Instructor
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <Input
                    id="instructor-id"
                    data-testid="instructor-id-input"
                    type="text"
                    placeholder="Ej: INST001"
                    value={instructorId}
                    onChange={(e) => setInstructorId(e.target.value)}
                    required
                    className="pl-11 h-12 border-slate-200 focus:border-blue-400 focus:ring-blue-400"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="dni" className="text-slate-700 font-medium">
                  DNI (Contraseña)
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <Input
                    id="dni"
                    data-testid="dni-input"
                    type="password"
                    placeholder="Ingresa tu DNI"
                    value={dni}
                    onChange={(e) => setDni(e.target.value)}
                    required
                    className="pl-11 h-12 border-slate-200 focus:border-blue-400 focus:ring-blue-400"
                  />
                </div>
              </div>

              <Button 
                type="submit" 
                data-testid="login-submit-button"
                className="w-full h-12 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-medium shadow-lg hover:shadow-xl transition-all duration-200"
                disabled={loading}
              >
                {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
              </Button>

              <div className="text-center mt-4">
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-slate-600 mt-6">
          Sistema de gestión académica v1.0
        </p>
      </div>
    </div>
  );
}