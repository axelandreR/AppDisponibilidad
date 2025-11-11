import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Clock, MessageSquare } from 'lucide-react';

const DAYS = [
  { key: 'lunes', label: 'Lunes' },
  { key: 'martes', label: 'Martes' },
  { key: 'miercoles', label: 'Miércoles' },
  { key: 'jueves', label: 'Jueves' },
  { key: 'viernes', label: 'Viernes' },
  { key: 'sabado', label: 'Sábado' },
  { key: 'domingo', label: 'Domingo' }
];

export default function AvailabilityViewModal({ open, onClose, availability }) {
  if (!availability) return null;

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

  const formatTimeRange = (slots) => {
    if (slots.length === 0) return 'Sin disponibilidad';
    
    const sorted = [...slots].sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio));
    const ranges = [];
    let currentRange = [sorted[0]];
    
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i - 1].hora_fin === sorted[i].hora_inicio) {
        currentRange.push(sorted[i]);
      } else {
        ranges.push(currentRange);
        currentRange = [sorted[i]];
      }
    }
    ranges.push(currentRange);
    
    return ranges.map(range => 
      `${range[0].hora_inicio} - ${range[range.length - 1].hora_fin}`
    ).join(', ');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto" data-testid="availability-view-modal">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-2">
            <Clock className="w-6 h-6 text-blue-600" />
            Disponibilidad - Versión {availability.version}
          </DialogTitle>
          <DialogDescription>
            Actualizado: {formatDate(availability.updated_at)}
          </DialogDescription>
        </DialogHeader>

        {availability.observaciones && (
          <Alert className="border-blue-200 bg-blue-50">
            <MessageSquare className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              <strong>Observaciones:</strong> {availability.observaciones}
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-3 mt-4" data-testid="availability-details">
          {DAYS.map(day => {
            const slots = availability[day.key] || [];
            const hasSlots = slots.length > 0;
            
            return (
              <Card key={day.key} className="p-4 border-slate-200" data-testid={`day-card-${day.key}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-slate-800">{day.label}</h3>
                      {hasSlots && (
                        <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                          {slots.length} bloques
                        </Badge>
                      )}
                    </div>
                    <p className={`text-sm ${
                      hasSlots ? 'text-slate-700' : 'text-slate-400 italic'
                    }`}>
                      {formatTimeRange(slots)}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}