import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Save, Calendar } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ConfigurationPanel() {
  const [config, setConfig] = useState({
    habilitado: true,
    fecha_inicio: '',
    fecha_fin: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/configuracion/disponibilidad`);
      setConfig({
        habilitado: response.data.habilitado,
        fecha_inicio: response.data.fecha_inicio || '',
        fecha_fin: response.data.fecha_fin || ''
      });
    } catch (error) {
      console.error('Error loading config:', error);
      toast.error('Error al cargar configuración');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API}/configuracion/disponibilidad`,
        {
          habilitado: config.habilitado,
          fecha_inicio: config.fecha_inicio || null,
          fecha_fin: config.fecha_fin || null
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      toast.success('Configuración guardada exitosamente');
    } catch (error) {
      console.error('Error saving config:', error);
      toast.error('Error al guardar configuración');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">Cargando configuración...</div>;
  }

  return (
    <Card className="shadow-xl border-0 backdrop-blur-sm bg-white/90" data-testid="configuration-card">
      <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-purple-50 to-pink-50">
        <CardTitle className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Calendar className="w-6 h-6 text-purple-600" />
          Configuración de Disponibilidad
        </CardTitle>
        <CardDescription className="mt-1 text-slate-600">
          Configura las fechas en las que los instructores pueden cargar su disponibilidad
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
          <div>
            <Label htmlFor="habilitado" className="text-base font-semibold text-slate-800">
              Habilitar carga de disponibilidad
            </Label>
            <p className="text-sm text-slate-600 mt-1">
              Permite que los instructores suban o actualicen su disponibilidad
            </p>
          </div>
          <Switch
            id="habilitado"
            data-testid="enable-switch"
            checked={config.habilitado}
            onCheckedChange={(checked) => setConfig({ ...config, habilitado: checked })}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="fecha_inicio" className="text-slate-700 font-medium">
              Fecha de Inicio
            </Label>
            <Input
              id="fecha_inicio"
              data-testid="fecha-inicio-input"
              type="date"
              value={config.fecha_inicio}
              onChange={(e) => setConfig({ ...config, fecha_inicio: e.target.value })}
              className="border-slate-200"
            />
            <p className="text-xs text-slate-500">
              Fecha desde la cual se puede cargar disponibilidad
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="fecha_fin" className="text-slate-700 font-medium">
              Fecha de Fin
            </Label>
            <Input
              id="fecha_fin"
              data-testid="fecha-fin-input"
              type="date"
              value={config.fecha_fin}
              onChange={(e) => setConfig({ ...config, fecha_fin: e.target.value })}
              className="border-slate-200"
            />
            <p className="text-xs text-slate-500">
              Fecha hasta la cual se puede cargar disponibilidad
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200">
          <Button
            onClick={handleSave}
            data-testid="save-config-button"
            disabled={saving}
            className="gap-2 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Guardando...' : 'Guardar Configuración'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}