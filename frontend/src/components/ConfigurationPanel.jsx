import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Save, Calendar, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ConfigurationPanel() {
  const [config, setConfig] = useState({
    periodo_academico: '',
    inicio_periodo: '',
    fin_periodo: '',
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
        periodo_academico: response.data.periodo_academico || '',
        inicio_periodo: response.data.inicio_periodo || '',
        fin_periodo: response.data.fin_periodo || '',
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
    // Validar campos obligatorios
    if (!config.periodo_academico || !config.inicio_periodo || !config.fin_periodo) {
      toast.error('Los campos Periodo Académico, Inicio y Fin del Periodo son obligatorios');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API}/configuracion/disponibilidad`,
        {
          periodo_academico: config.periodo_academico,
          inicio_periodo: config.inicio_periodo,
          fin_periodo: config.fin_periodo,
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

  const isBasicInfoComplete = config.periodo_academico && config.inicio_periodo && config.fin_periodo;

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
          Configura el periodo académico y las fechas de carga de disponibilidad
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        <Alert className="border-blue-200 bg-blue-50">
          <AlertCircle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800 text-sm">
            <strong>Campos obligatorios:</strong> Periodo Académico, Inicio del Periodo y Fin del Periodo deben completarse antes de habilitar la carga.
          </AlertDescription>
        </Alert>

        {/* Información del Periodo Académico */}
        <div className="space-y-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
          <h3 className="font-semibold text-slate-800 text-lg">Información del Periodo Académico</h3>
          
          <div className="space-y-2">
            <Label htmlFor="periodo_academico" className="text-slate-700 font-medium">
              Periodo Académico <span className="text-red-500">*</span>
            </Label>
            <Input
              id="periodo_academico"
              data-testid="periodo-academico-input"
              type="text"
              placeholder="Ej: 2025-1, Verano 2025"
              value={config.periodo_academico}
              onChange={(e) => setConfig({ ...config, periodo_academico: e.target.value })}
              className="border-slate-200"
            />
            <p className="text-xs text-slate-500">
              Nombre o código del periodo académico
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="inicio_periodo" className="text-slate-700 font-medium">
                Inicio del Periodo <span className="text-red-500">*</span>
              </Label>
              <Input
                id="inicio_periodo"
                data-testid="inicio-periodo-input"
                type="date"
                value={config.inicio_periodo}
                onChange={(e) => setConfig({ ...config, inicio_periodo: e.target.value })}
                className="border-slate-200"
              />
              <p className="text-xs text-slate-500">
                Fecha de inicio del periodo académico
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fin_periodo" className="text-slate-700 font-medium">
                Fin del Periodo <span className="text-red-500">*</span>
              </Label>
              <Input
                id="fin_periodo"
                data-testid="fin-periodo-input"
                type="date"
                value={config.fin_periodo}
                onChange={(e) => setConfig({ ...config, fin_periodo: e.target.value })}
                className="border-slate-200"
              />
              <p className="text-xs text-slate-500">
                Fecha de fin del periodo académico
              </p>
            </div>
          </div>
        </div>

        {/* Configuración de Carga */}
        {isBasicInfoComplete ? (
          <div className="space-y-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <h3 className="font-semibold text-slate-800 text-lg">Configuración de Carga</h3>
            
            <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-slate-200">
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
                  Fecha de Inicio de Carga (Opcional)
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
                  Fecha de Fin de Carga (Opcional)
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
          </div>
        ) : (
          <Alert className="border-amber-200 bg-amber-50">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-800">
              Complete los campos obligatorios del Periodo Académico para habilitar las opciones de configuración de carga.
            </AlertDescription>
          </Alert>
        )}

        <div className="pt-4 border-t border-slate-200">
          <Button
            onClick={handleSave}
            data-testid="save-config-button"
            disabled={saving || !isBasicInfoComplete}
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