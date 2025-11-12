import { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Edit, Trash2, Search } from 'lucide-react';

export default function InstructorTable({ instructors, onEdit, onDelete }) {
  const [searchQuery, setSearchQuery] = useState('');

  // Filtrar instructores por búsqueda
  const filteredInstructors = instructors.filter(instructor => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      instructor.instructor_id.toLowerCase().includes(query) ||
      instructor.nombre.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-4">
      {/* Buscador */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input
          placeholder="Buscar por ID o Nombre..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          data-testid="search-instructor-input"
          className="pl-10"
        />
      </div>

      {/* Tabla */}
      <div className="rounded-lg border border-slate-200 overflow-hidden" data-testid="instructor-table">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="font-semibold">ID</TableHead>
              <TableHead className="font-semibold">Nombre</TableHead>
              <TableHead className="font-semibold">Email</TableHead>
              <TableHead className="font-semibold">Rol</TableHead>
              <TableHead className="font-semibold">Estado</TableHead>
              <TableHead className="font-semibold text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredInstructors.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                  {searchQuery ? 'No se encontraron resultados' : 'No hay instructores registrados'}
                </TableCell>
              </TableRow>
            ) : (
              filteredInstructors.map((instructor) => (
                <TableRow key={instructor.id} data-testid={`instructor-row-${instructor.instructor_id}`}>
                  <TableCell className="font-medium" data-testid={`instructor-id-${instructor.instructor_id}`}>
                    {instructor.instructor_id}
                  </TableCell>
                  <TableCell data-testid={`instructor-name-${instructor.instructor_id}`}>
                    {instructor.nombre}
                  </TableCell>
                  <TableCell data-testid={`instructor-email-${instructor.instructor_id}`}>
                    {instructor.email}
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant={instructor.rol === 'admin' ? 'default' : 'secondary'}
                      className={instructor.rol === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}
                      data-testid={`instructor-rol-${instructor.instructor_id}`}
                    >
                      {instructor.rol}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant={instructor.activo ? 'default' : 'secondary'}
                      className={instructor.activo ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'}
                      data-testid={`instructor-status-${instructor.instructor_id}`}
                    >
                      {instructor.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        data-testid={`edit-instructor-${instructor.instructor_id}`}
                        variant="outline"
                        size="sm"
                        onClick={() => onEdit(instructor)}
                        className="hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        data-testid={`delete-instructor-${instructor.instructor_id}`}
                        variant="outline"
                        size="sm"
                        onClick={() => onDelete(instructor.instructor_id)}
                        className="hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      
      {searchQuery && (
        <p className="text-sm text-slate-600 text-center">
          Mostrando {filteredInstructors.length} de {instructors.length} instructor{instructors.length !== 1 ? 'es' : ''}
        </p>
      )}
    </div>
  );
}