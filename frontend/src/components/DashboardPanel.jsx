import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { BarChart3, Download, Users, CheckCircle2, XCircle, TrendingDown, Clock, Calendar, Search, Filter } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function DashboardPanel() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('name');

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (error) {
      console.error('Error loading stats:', error);
      toast.error('Error al cargar estadísticas');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadConsolidated = async () => {
    setDownloading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/dashboard/consolidated-excel`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'disponibilidad_consolidada.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Disponibilidad consolidada descargada exitosamente');
    } catch (error) {
      console.error('Error downloading:', error);
      toast.error('Error al descargar disponibilidad consolidada');
    } finally {
      setDownloading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Filtrar y ordenar instructores
  const getFilteredAndSortedInstructors = () => {
    if (!stats || !stats.instructors_list) return [];

    let filtered = stats.instructors_list;

    // Filtrar por búsqueda
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(instructor => 
        instructor.instructor_id.toLowerCase().includes(query) ||
        instructor.nombre.toLowerCase().includes(query)
      );
    }

    // Filtrar por estado
    if (filterStatus !== 'all') {
      if (filterStatus === 'with') {
        filtered = filtered.filter(i => i.has_availability);
      } else if (filterStatus === 'without') {
        filtered = filtered.filter(i => !i.has_availability);
      }
    }

    // Ordenar
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.nombre.localeCompare(b.nombre);
        case 'hours_desc':
          return b.total_hours_week - a.total_hours_week;
        case 'hours_asc':
          return a.total_hours_week - b.total_hours_week;
        case 'days_desc':
          return b.days_with_availability - a.days_with_availability;
        case 'days_asc':
          return a.days_with_availability - b.days_with_availability;
        default:
          return 0;
      }
    });

    return sorted;
  };

  if (loading) {
    return <div className="text-center py-8">Cargando estadísticas...</div>;
  }

  if (!stats) {
    return <div className="text-center py-8">No se pudieron cargar las estadísticas</div>;
  }

  const { summary, least_availability_top10 } = stats;
  const filteredInstructors = getFilteredAndSortedInstructors();

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-blue-700 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Total Instructores
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-900">{summary.total_instructors}</div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-green-700 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Con Disponibilidad
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-900">{summary.with_availability}</div>
            <p className="text-xs text-green-700 mt-1">
              {summary.total_instructors > 0 
                ? `${Math.round((summary.with_availability / summary.total_instructors) * 100)}%`
                : '0%'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-red-50 to-red-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-red-700 flex items-center gap-2">
              <XCircle className="w-4 h-4" />
              Sin Disponibilidad
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-900">{summary.without_availability}</div>
            <p className="text-xs text-red-700 mt-1">
              {summary.total_instructors > 0
                ? `${Math.round((summary.without_availability / summary.total_instructors) * 100)}%`
                : '0%'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Download Button */}
      <Card className="shadow-xl border-0 backdrop-blur-sm bg-white/90">
        <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-purple-50 to-pink-50">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl font-bold text-slate-800">Disponibilidad Consolidada</CardTitle>
              <CardDescription className="mt-1 text-slate-600">
                Descarga el reporte consolidado de todos los instructores
              </CardDescription>
            </div>
            <Button
              onClick={handleDownloadConsolidated}
              disabled={downloading}
              data-testid="download-consolidated-button"
              className="gap-2 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
            >
              <Download className="w-4 h-4" />
              {downloading ? 'Descargando...' : 'Descargar Excel'}
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Instructors List */}
      <Card className="shadow-xl border-0 backdrop-blur-sm bg-white/90">
        <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-blue-50 to-indigo-50">
          <CardTitle className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            Lista de Instructores
          </CardTitle>
          <CardDescription className="mt-1 text-slate-600">
            Estado y estadísticas de disponibilidad de cada instructor
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          {/* Buscador y Filtros */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar por ID o Nombre..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="search-instructors-input"
                className="pl-10"
              />
            </div>
            
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger data-testid="filter-status-select">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  <SelectValue placeholder="Filtrar por estado" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="with">Con Disponibilidad</SelectItem>
                <SelectItem value="without">Sin Disponibilidad</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger data-testid="sort-by-select">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Nombre (A-Z)</SelectItem>
                <SelectItem value="hours_desc">Horas (Mayor a Menor)</SelectItem>
                <SelectItem value="hours_asc">Horas (Menor a Mayor)</SelectItem>
                <SelectItem value="days_desc">Días (Mayor a Menor)</SelectItem>
                <SelectItem value="days_asc">Días (Menor a Mayor)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Tabla con scroll */}
          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <div className="max-h-[440px] overflow-y-auto" data-testid="instructors-table-container">
              <Table>
                <TableHeader className="sticky top-0 bg-slate-50 z-10">
                  <TableRow>
                    <TableHead className="font-semibold">ID</TableHead>
                    <TableHead className="font-semibold">Nombre</TableHead>
                    <TableHead className="font-semibold">Estado</TableHead>
                    <TableHead className="font-semibold">Actualizaciones</TableHead>
                    <TableHead className="font-semibold">Última Actualización</TableHead>
                    <TableHead className="font-semibold">Horas/Semana</TableHead>
                    <TableHead className="font-semibold">Días Disponibles</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInstructors.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                        {searchQuery || filterStatus !== 'all' 
                          ? 'No se encontraron resultados'
                          : 'No hay instructores registrados'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredInstructors.map((instructor) => (
                      <TableRow key={instructor.instructor_id} data-testid={`instructor-stats-${instructor.instructor_id}`}>
                        <TableCell className="font-medium">{instructor.instructor_id}</TableCell>
                        <TableCell>{instructor.nombre}</TableCell>
                        <TableCell>
                          {instructor.has_availability ? (
                            <Badge className="bg-green-100 text-green-700 border-green-200">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Cargado
                            </Badge>
                          ) : (
                            <Badge className="bg-red-100 text-red-700 border-red-200">
                              <XCircle className="w-3 h-3 mr-1" />
                              Sin Cargar
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <span className="font-medium">{instructor.total_versions}</span>
                            <span className="text-xs text-slate-500">versión{instructor.total_versions !== 1 ? 'es' : ''}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{formatDate(instructor.last_update)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4 text-blue-600" />
                            <span className="font-medium">{instructor.total_hours_week}</span>
                            <span className="text-xs text-slate-500">hrs</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4 text-green-600" />
                            <span className="font-medium">{instructor.days_with_availability}</span>
                            <span className="text-xs text-slate-500">día{instructor.days_with_availability !== 1 ? 's' : ''}</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
          
          <p className="text-sm text-slate-600 text-center">
            Mostrando {filteredInstructors.length} de {stats.instructors_list.length} instructor{stats.instructors_list.length !== 1 ? 'es' : ''}
          </p>
        </CardContent>
      </Card>

      {/* Top 10 Least Availability */}
      <Card className="shadow-xl border-0 backdrop-blur-sm bg-white/90">
        <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-amber-50 to-orange-50">
          <CardTitle className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-amber-600" />
            Top 10 - Menor Disponibilidad
          </CardTitle>
          <CardDescription className="mt-1 text-slate-600">
            Instructores con menos horas de disponibilidad semanal
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          {least_availability_top10.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              No hay datos suficientes
            </div>
          ) : (
            <div className="space-y-2">
              {least_availability_top10.map((instructor, index) => (
                <div
                  key={instructor.instructor_id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                  data-testid={`least-availability-${index}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-sm">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium text-slate-800">{instructor.nombre}</p>
                      <p className="text-xs text-slate-600">{instructor.instructor_id}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-600" />
                      <span className="font-bold text-lg text-slate-800">{instructor.total_hours_week}</span>
                      <span className="text-sm text-slate-600">hrs/semana</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {instructor.days_with_availability} día{instructor.days_with_availability !== 1 ? 's' : ''} disponible{instructor.days_with_availability !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}