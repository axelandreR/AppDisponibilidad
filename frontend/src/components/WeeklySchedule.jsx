import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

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
  for (let hour = 6; hour < 22; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const startHour = hour.toString().padStart(2, '0');
      const startMin = minute.toString().padStart(2, '0');
      const endHour = (minute === 30 ? hour + 1 : hour).toString().padStart(2, '0');
      const endMin = (minute === 30 ? '00' : '30');
      
      slots.push({
        hora_inicio: `${startHour}:${startMin}`,
        hora_fin: `${endHour}:${endMin}`,
        disponible: false
      });
    }
  }
  return slots;
};

const TIME_SLOTS = generateTimeSlots();

export default function WeeklySchedule({ availability, onUpdate }) {
  const [selectedDay, setSelectedDay] = useState('lunes');

  const toggleSlot = (slotIndex) => {
    const currentDaySlots = availability[selectedDay] || [];
    const slot = TIME_SLOTS[slotIndex];
    
    const existingIndex = currentDaySlots.findIndex(
      s => s.hora_inicio === slot.hora_inicio
    );

    let newSlots;
    if (existingIndex >= 0) {
      // Remove slot
      newSlots = currentDaySlots.filter((_, i) => i !== existingIndex);
    } else {
      // Add slot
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
      {/* Day Selector */}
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

      {/* Action Buttons */}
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

      {/* Time Slots Grid */}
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