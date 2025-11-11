import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

export default function ObservationsModal({ open, onClose, onSave }) {
  const [hasObservations, setHasObservations] = useState('no');
  const [observations, setObservations] = useState('');
  const [error, setError] = useState('');

  const wordCount = observations.trim().split(/\s+/).filter(word => word.length > 0).length;
  const maxWords = 500;

  const handleSave = () => {
    if (hasObservations === 'si') {
      if (observations.trim() === '') {
        setError('Por favor ingresa las observaciones');
        return;
      }
      if (wordCount > maxWords) {
        setError(`Las observaciones no pueden exceder ${maxWords} palabras`);
        return;
      }
      onSave(observations.trim());
    } else {
      onSave(null);
    }
  };

  const handleClose = () => {
    setHasObservations('no');
    setObservations('');
    setError('');
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl" data-testid="observations-modal">
        <DialogHeader>
          <DialogTitle className="text-2xl">Agregar Observaciones</DialogTitle>
          <DialogDescription>
            ¿Deseas agregar alguna observación a tu disponibilidad?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <RadioGroup value={hasObservations} onValueChange={setHasObservations}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="no" id="no" data-testid="radio-no" />
              <Label htmlFor="no" className="cursor-pointer">No, continuar sin observaciones</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="si" id="si" data-testid="radio-si" />
              <Label htmlFor="si" className="cursor-pointer">Sí, agregar observaciones</Label>
            </div>
          </RadioGroup>

          {hasObservations === 'si' && (
            <div className="space-y-2">
              <Label htmlFor="observations">Observaciones (máximo {maxWords} palabras)</Label>
              <Textarea
                id="observations"
                data-testid="observations-textarea"
                placeholder="Escribe tus observaciones aquí..."
                value={observations}
                onChange={(e) => {
                  setObservations(e.target.value);
                  setError('');
                }}
                rows={6}
                className="resize-none"
              />
              <div className="flex items-center justify-between text-sm">
                <span className={wordCount > maxWords ? 'text-red-600 font-medium' : 'text-slate-600'}>
                  {wordCount} / {maxWords} palabras
                </span>
              </div>
            </div>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button
            onClick={handleClose}
            variant="outline"
            data-testid="observations-cancel-button"
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSave}
            data-testid="observations-save-button"
            className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700"
          >
            Guardar Disponibilidad
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}