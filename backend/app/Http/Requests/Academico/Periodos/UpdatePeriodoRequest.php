<?php

namespace App\Http\Requests\Academico\Periodos;

use Illuminate\Validation\Rule;

/**
 * `PATCH /academico/periodos/{id}`: edición parcial de un periodo escolar.
 */
class UpdatePeriodoRequest extends PeriodoTargetRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('nombre') && is_string($this->input('nombre'))) {
            $this->merge(['nombre' => trim($this->input('nombre'))]);
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'nombre' => [
                'sometimes',
                'required',
                'string',
                'max:30',
                Rule::unique('periodos_escolares', 'nombre')->ignore($this->target()->id),
            ],
            'fecha_inicio' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'fecha_fin' => ['sometimes', 'required', 'date_format:Y-m-d'],
        ];
    }
}
