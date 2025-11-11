import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

export default function InstructorModal({ open, onClose, onSave, instructor }) {
  const [formData, setFormData] = useState({
    instructor_id: '',
    dni: '',
    nombre: '',
    email: '',
    rol: 'instructor',
    activo: true
  });

  useEffect(() => {
    if (instructor) {
      setFormData({
        instructor_id: instructor.instructor_id || '',
        dni: '',
        nombre: instructor.nombre || '',
        email: instructor.email || '',
        rol: instructor.rol || 'instructor',
        activo: instructor.activo !== undefined ? instructor.activo : true
      });
    } else {
      setFormData({
        instructor_id: '',
        dni: '',
        nombre: '',
        email: '',
        rol: 'instructor',
        activo: true
      });
    }
  }, [instructor, open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Only send fields that have values
    const dataToSend = {};
    Object.keys(formData).forEach(key => {
      if (formData[key] !== '' && formData[key] !== null && formData[key] !== undefined) {
        dataToSend[key] = formData[key];
      }
    });

    onSave(dataToSend);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="instructor-modal">
        <DialogHeader>
          <DialogTitle data-testid="modal-title">
            {instructor ? 'Editar Instructor' : 'Nuevo Instructor'}
          </DialogTitle>
          <DialogDescription>
            {instructor 
              ? 'Modifica los datos del instructor. Deja el DNI vacío si no deseas cambiarlo.'
              : 'Completa los datos del nuevo instructor.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" data-testid="instructor-form">
          <div className="space-y-2">
            <Label htmlFor="instructor_id">ID de Instructor</Label>
            <Input
              id="instructor_id"
              data-testid="modal-instructor-id-input"
              value={formData.instructor_id}
              onChange={(e) => setFormData({ ...formData, instructor_id: e.target.value })}
              placeholder="Ej: INST001"
              required={!instructor}
              disabled={!!instructor}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="nombre">Nombre Completo</Label>
            <Input
              id="nombre"
              data-testid="modal-nombre-input"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              placeholder="Nombre del instructor"
              required={!instructor}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              data-testid="modal-email-input"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="email@ejemplo.com"
              required={!instructor}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="dni">
              DNI {instructor && '(dejar vacío para no cambiar)'}
            </Label>
            <Input
              id="dni"
              data-testid="modal-dni-input"
              type="password"
              value={formData.dni}
              onChange={(e) => setFormData({ ...formData, dni: e.target.value })}
              placeholder="DNI del instructor"
              required={!instructor}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="rol">Rol</Label>
            <Select value={formData.rol} onValueChange={(value) => setFormData({ ...formData, rol: value })}>
              <SelectTrigger data-testid="modal-rol-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="instructor" data-testid="rol-option-instructor">Instructor</SelectItem>
                <SelectItem value="admin" data-testid="rol-option-admin">Administrador</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="activo">Estado Activo</Label>
            <Switch
              id="activo"
              data-testid="modal-activo-switch"
              checked={formData.activo}
              onCheckedChange={(checked) => setFormData({ ...formData, activo: checked })}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose} 
              data-testid="modal-cancel-button"
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button 
              type="submit" 
              data-testid="modal-save-button"
              className="flex-1 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700"
            >
              {instructor ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}