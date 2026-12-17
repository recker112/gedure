<?php

namespace App\Http\Requests\Academico\Inscripciones;

use App\Enums\Academico\EstadoInscripcion;
use App\Http\Requests\Academico\Secciones\SeccionTargetRequest;
use Illuminate\Validation\Rule;

/**
 * `GET /academico/secciones/{id}/inscripciones`: filtro opcional `estado`
 * (`activa` por defecto, `todos`, o cualquier `EstadoInscripcion`).
 */
class IndexInscripcionesRequest extends SeccionTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'estado' => ['sometimes', 'nullable', Rule::in([...EstadoInscripcion::values(), 'todos'])],
        ];
    }
}
