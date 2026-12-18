<?php

namespace App\Http\Requests\Notas\Cuaderno;

use App\Http\Requests\Notas\PlanillaTargetRequest;

/**
 * `POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/evaluaciones`.
 */
class StoreEvaluacionParcialRequest extends PlanillaTargetRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('titulo'))) {
            $this->merge(['titulo' => trim($this->input('titulo'))]);
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'titulo' => ['required', 'string', 'min:2', 'max:100'],
            'fecha' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'porcentaje' => ['required', 'integer', 'min:1', 'max:100'],
            'orden' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:50'],
        ];
    }
}
