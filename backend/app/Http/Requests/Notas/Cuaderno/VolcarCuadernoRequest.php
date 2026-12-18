<?php

namespace App\Http\Requests\Notas\Cuaderno;

use App\Http\Requests\Notas\PlanillaTargetRequest;

/**
 * `POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/volcar`.
 */
class VolcarCuadernoRequest extends PlanillaTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'inscripcion_ids' => ['sometimes', 'nullable', 'array', 'max:200'],
            'inscripcion_ids.*' => ['required', 'integer', 'min:1'],
            'tratar_vacias_como_cero' => ['sometimes', 'boolean'],
        ];
    }
}
