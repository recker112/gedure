<?php

namespace App\Http\Requests\Academico\Inscripciones;

use App\Http\Requests\Academico\Secciones\SeccionTargetRequest;

/**
 * `POST /academico/secciones/{id}/inscripciones`: alta individual o en bloque.
 */
class StoreInscripcionesRequest extends SeccionTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'estudiante_ids' => ['required', 'array', 'min:1', 'max:100'],
            'estudiante_ids.*' => ['required', 'integer', 'min:1'],
            'fecha_inscripcion' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
        ];
    }
}
