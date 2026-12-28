<?php

namespace App\Http\Requests\Academico\Periodos;

/**
 * `PATCH /academico/lapsos/{id}`: edición parcial de nombre y fechas del lapso.
 */
class UpdateLapsoRequest extends LapsoTargetRequest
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
            'nombre' => ['sometimes', 'required', 'string', 'max:40'],
            'fecha_inicio' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'fecha_fin' => ['sometimes', 'required', 'date_format:Y-m-d'],
        ];
    }
}
