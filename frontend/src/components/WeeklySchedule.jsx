import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

const DAYS = [
  { key: 'lunes', label: 'Lunes' },
  { key: 'martes', label: 'Martes' },
  { key: 'miercoles', label: 'Miércoles' },
  { key: 'jueves', label: 'Jueves' },
  { key: 'viernes', label: 'Viernes' },
  { key: 'sabado', label: 'Sábado' },
  { key: 'domingo', label: 'Domingo' }
];

const generateTimeSlots = () => {
  const slots = [];
  const startHour = 7;
  const startMinute = 30;
  const endHour = 22;
  const endMinute = 30;
  
  let currentHour = startHour;
  let currentMinute = startMinute;
  
  while (currentHour < endHour || (currentHour === endHour && currentMinute <= endMinute)) {
    const startH = currentHour.toString().padStart(2, '0');
    const startM = currentMinute.toString().padStart(2, '0');
    
    currentMinute += 30;
    if (currentMinute >= 60) {
      currentMinute = 0;
      currentHour += 1;
    }
    
    const endH = currentHour.toString().padStart(2, '0');
    const endM = currentMinute.toString().padStart(2, '0');
    
    slots.push({
      hora_inicio: `${startH}:${startM}`,
      hora_fin: `${endH}:${endM}`,
      disponible: false
    });
    
    if (currentHour === endHour && currentMinute === 0) break;
  }
  
  return slots;
};

const TIME_SLOTS = generateTimeSlots();

const findRanges = (slots) => {
  if (slots.length === 0) return [];
  
  const sortedSlots = [...slots].sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio));
  const ranges = [];
  let currentRange = [sortedSlots[0]];
  
  for (let i = 1; i < sortedSlots.length; i++) {
    const prev = sortedSlots[i - 1];
    const curr = sortedSlots[i];
    
    if (prev.hora_fin === curr.hora_inicio) {
      currentRange.push(curr);
    } else {
      ranges.push([...currentRange]);
      currentRange = [curr];
    }
  }
  ranges.push(currentRange);
  
  return ranges;
};

const validateRanges = (ranges) => {
  for (const range of ranges) {
    if (range.length < 4) {
      return false;
    }
  }
  return true;
};

export default function WeeklySchedule({ availability, onUpdate }) {
  const [selectedDay, setSelectedDay] = useState('lunes');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    validateSelection();
  }, [availability, selectedDay]);

  const validateSelection = () => {
    const currentDaySlots = availability[selectedDay] || [];
    
    if (currentDaySlots.length === 0) {
      setValidationError('');
      return;
    }
    
    const ranges = findRanges(currentDaySlots);
    const isValid = validateRanges(ranges);
    
    if (!isValid) {
      setValidationError('La disponibilidad debe ser mayor a 2 horas (4 bloques consecutivos)');
    } else {
      setValidationError('');
    }
  };

  const toggleSlot = (slotIndex) => {
    const currentDaySlots = availability[selectedDay] || [];
    const slot = TIME_SLOTS[slotIndex];
    
    const existingIndex = currentDaySlots.findIndex(
      s => s.hora_inicio === slot.hora_inicio
    );

    let newSlots;
    if (existingIndex >= 0) {
      newSlots = currentDaySlots.filter((_, i) => i !== existingIndex);
    } else {
      newSlots = [...currentDaySlots, { ...slot, disponible: true }];
    }

    onUpdate(selectedDay, newSlots);
  };

  const isSlotSelected = (slot) => {
    const currentDaySlots = availability[selectedDay] || [];
    return currentDaySlots.some(s => s.hora_inicio === slot.hora_inicio);
  };

  const selectAll = () => {
    onUpdate(selectedDay, TIME_SLOTS.map(s => ({ ...s, disponible: true })));
  };

  const clearAll = () => {
    onUpdate(selectedDay, []);
  };

  const selectedDayData = DAYS.find(d => d.key === selectedDay);
  const selectedCount = (availability[selectedDay] || []).length;

  return (
    <div className="space-y-6" data-testid="weekly-schedule">
      {validationError && (
        <Alert variant="destructive" data-testid="validation-error">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="font-medium">
            {validationError}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap gap-2" data-testid="day-selector">
        {DAYS.map(day => {
          const count = (availability[day.key] || []).length;
          return (
            <Button
              key={day.key}
              data-testid={`day-tab-${day.key}`}
              onClick={() => setSelectedDay(day.key)}
              variant={selectedDay === day.key ? 'default' : 'outline'}
              className={`relative transition-all duration-200 ${
                selectedDay === day.key
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md scale-105'
                  : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              <span>{day.label}</span>
              {count > 0 && (
                <Badge 
                  variant="secondary" 
                  className="ml-2 bg-white/20 text-white text-xs px-1.5 py-0"
                  data-testid={`day-badge-${day.key}`}
                >
                  {count}
                </Badge>
              )}
            </Button>
          );
        })}
      </div>

      <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
        <div>
          <h3 className="font-semibold text-slate-800" data-testid="selected-day-title">{selectedDayData.label}</h3>
          <p className="text-sm text-slate-600" data-testid="selected-count">
            {selectedCount} bloque{selectedCount !== 1 ? 's' : ''} seleccionado{selectedCount !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={clearAll} 
            data-testid="clear-all-button"
            variant="outline" 
            size="sm"
            className="hover:bg-red-50 hover:text-red-600 hover:border-red-200"
          >
            Limpiar Todo
          </Button>
          <Button 
            onClick={selectAll} 
            data-testid="select-all-button"
            variant="outline" 
            size="sm"
            className="hover:bg-green-50 hover:text-green-600 hover:border-green-200"
          >
            Seleccionar Todo
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2" data-testid="time-slots-grid">
        {TIME_SLOTS.map((slot, index) => {
          const selected = isSlotSelected(slot);
          return (
            <button
              key={index}
              data-testid={`time-slot-${slot.hora_inicio}`}
              onClick={() => toggleSlot(index)}
              className={`p-3 rounded-lg border-2 text-sm font-medium transition-all duration-200 hover:scale-105 ${
                selected
                  ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white border-blue-600 shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50'
              }`}
            >
              <div className="text-center">
                <div className="font-semibold">{slot.hora_inicio}</div>
                <div className="text-xs opacity-75">{slot.hora_fin}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}