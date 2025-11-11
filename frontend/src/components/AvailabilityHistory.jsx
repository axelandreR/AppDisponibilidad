import { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, Download, CheckCircle2 } from 'lucide-react';
import AvailabilityViewModal from '@/components/AvailabilityViewModal';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AvailabilityHistory({ history }) {
  const [selectedAvailability, setSelectedAvailability] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleView = (availability) => {
    setSelectedAvailability(availability);
    setModalOpen(true);
  };

  const handleDownload = async (availability) => {
    setDownloading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API}/availability/${availability.instructor_id}/download-excel`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `disponibilidad_v${availability.version}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Disponibilidad descargada exitosamente');
    } catch (error) {
      console.error('Error downloading:', error);
      toast.error('Error al descargar la disponibilidad');
    } finally {
      setDownloading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // La última disponibilidad es la primera en el array (version más alta)
  const latestVersion = history.length > 0 ? history[0].version : null;

  return (
    <>
      <div className="rounded-lg border border-slate-200 overflow-hidden" data-testid="availability-history-table">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="font-semibold">Versión</TableHead>
              <TableHead className="font-semibold">Fecha de Carga/Actualización</TableHead>
              <TableHead className="font-semibold">Estado</TableHead>
              <TableHead className="font-semibold text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {history.map((availability) => {
              const isLatest = availability.version === latestVersion;
              
              return (
                <TableRow key={availability.id} data-testid={`history-row-${availability.version}`}>
                  <TableCell className="font-medium" data-testid={`version-${availability.version}`}>
                    <div className="flex items-center gap-2">
                      Disponibilidad {availability.version}
                      {isLatest && (
                        <CheckCircle2 
                          className="w-5 h-5 text-green-600" 
                          data-testid="check-latest"
                        />
                      )}
                    </div>
                  </TableCell>
                  <TableCell data-testid={`date-${availability.version}`}>
                    {formatDate(availability.updated_at)}
                  </TableCell>
                  <TableCell>
                    {isLatest && (
                      <Badge 
                        className="bg-green-100 text-green-700 border-green-200"
                        data-testid={`badge-latest-${availability.version}`}
                      >
                        Última versión
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        data-testid={`view-button-${availability.version}`}
                        variant="outline"
                        size="sm"
                        onClick={() => handleView(availability)}
                        className="gap-2 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200"
                      >
                        <Eye className="w-4 h-4" />
                        Ver
                      </Button>
                      {isLatest && (
                        <Button
                          data-testid={`download-button-${availability.version}`}
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownload(availability)}
                          disabled={downloading}
                          className="gap-2 hover:bg-green-50 hover:text-green-600 hover:border-green-200"
                        >
                          <Download className="w-4 h-4" />
                          {downloading ? 'Descargando...' : 'Descargar Excel'}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <AvailabilityViewModal 
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        availability={selectedAvailability}
      />
    </>
  );
}