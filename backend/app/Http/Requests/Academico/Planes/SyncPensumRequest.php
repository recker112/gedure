<?php

namespace App\Http\Requests\Academico\Planes;

use Illuminate\Validation\Rule;

/**
 * `PUT /academico/grados/{id}/pensum`: sincroniza las materias del grado.
 */
class SyncPensumRequest extends GradoTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'materias' => ['present', 'array', 'max:50'],
            'materias.*.materia_id' => ['required', 'integer', 'distinct', Rule::exists('materias', 'id')],
            'materias.*.orden' => ['required', 'integer', 'min:1', 'max:100'],
            'materias.*.horas_semanales' => ['nullable', 'integer', 'min:1', 'max:40'],
            'materias.*.obligatoria' => ['sometimes', 'boolean'],
        ];
    }
}
