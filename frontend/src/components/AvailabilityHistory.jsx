import { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Eye } from 'lucide-react';
import AvailabilityViewModal from '@/components/AvailabilityViewModal';

export default function AvailabilityHistory({ history }) {
  const [selectedAvailability, setSelectedAvailability] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const handleView = (availability) => {
    setSelectedAvailability(availability);
    setModalOpen(true);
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

  return (
    <>
      <div className="rounded-lg border border-slate-200 overflow-hidden" data-testid="availability-history-table">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="font-semibold">Versión</TableHead>
              <TableHead className="font-semibold">Fecha de Carga/Actualización</TableHead>
              <TableHead className="font-semibold text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {history.map((availability, index) => (
              <TableRow key={availability.id} data-testid={`history-row-${availability.version}`}>
                <TableCell className="font-medium" data-testid={`version-${availability.version}`}>
                  Disponibilidad {availability.version}
                </TableCell>
                <TableCell data-testid={`date-${availability.version}`}>
                  {formatDate(availability.updated_at)}
                </TableCell>
                <TableCell className="text-right">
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
                </TableCell>
              </TableRow>
            ))}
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