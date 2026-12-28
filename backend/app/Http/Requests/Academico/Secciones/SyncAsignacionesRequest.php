<?php

namespace App\Http\Requests\Academico\Secciones;

use Illuminate\Validation\Rule;

/**
 * `PUT /academico/secciones/{id}/asignaciones`: sincroniza el mapa de
 * profesores por materia de la sección.
 */
class SyncAsignacionesRequest extends SeccionTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'asignaciones' => ['present', 'array', 'max:50'],
            'asignaciones.*.materia_id' => ['required', 'integer', 'distinct', Rule::exists('materias', 'id')],
            'asignaciones.*.profesor_id' => ['required', 'integer', Rule::exists('users', 'id')],
        ];
    }
}
