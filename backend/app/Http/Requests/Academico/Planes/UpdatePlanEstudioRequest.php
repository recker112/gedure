<?php

namespace App\Http\Requests\Academico\Planes;

use Illuminate\Validation\Rule;

/**
 * `PATCH /academico/planes-estudio/{id}`.
 */
class UpdatePlanEstudioRequest extends PlanEstudioTargetRequest
{
    protected function prepareForValidation(): void
    {
        $cambios = [];
        if ($this->has('nombre') && is_string($this->input('nombre'))) {
            $cambios['nombre'] = trim($this->input('nombre'));
        }
        if ($this->has('codigo_ministerio') && is_string($this->input('codigo_ministerio'))) {
            $cambios['codigo_ministerio'] = mb_strtoupper(trim($this->input('codigo_ministerio')));
        }
        if ($cambios !== []) {
            $this->merge($cambios);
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
                'max:100',
                Rule::unique('planes_estudio', 'nombre')->ignore($this->target()->id),
            ],
            'codigo_ministerio' => [
                'sometimes',
                'required',
                'string',
                'max:30',
                Rule::unique('planes_estudio', 'codigo_ministerio')->ignore($this->target()->id),
            ],
            'activo' => ['sometimes', 'boolean'],
        ];
    }
}
