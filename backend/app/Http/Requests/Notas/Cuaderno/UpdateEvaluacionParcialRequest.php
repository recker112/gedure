<?php

namespace App\Http\Requests\Notas\Cuaderno;

/**
 * `PATCH /notas/cuaderno/evaluaciones/{id}`.
 */
class UpdateEvaluacionParcialRequest extends EvaluacionParcialTargetRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('titulo') && is_string($this->input('titulo'))) {
            $this->merge(['titulo' => trim($this->input('titulo'))]);
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'titulo' => ['sometimes', 'required', 'string', 'min:2', 'max:100'],
            'fecha' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'porcentaje' => ['sometimes', 'required', 'integer', 'min:1', 'max:100'],
            'orden' => ['sometimes', 'required', 'integer', 'min:1', 'max:50'],
        ];
    }
}
