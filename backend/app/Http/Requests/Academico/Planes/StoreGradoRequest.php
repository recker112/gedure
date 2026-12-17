<?php

namespace App\Http\Requests\Academico\Planes;

use Illuminate\Validation\Rule;

/**
 * `POST /academico/planes-estudio/{id}/grados`.
 */
class StoreGradoRequest extends PlanEstudioTargetRequest
{
    protected function prepareForValidation(): void
    {
        $cambios = [];
        if (is_string($this->input('nombre'))) {
            $cambios['nombre'] = trim($this->input('nombre'));
        }
        if (is_string($this->input('nombre_corto'))) {
            $cambios['nombre_corto'] = trim($this->input('nombre_corto'));
        }
        if ($cambios !== []) {
            $this->merge($cambios);
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'orden' => [
                'required',
                'integer',
                'min:1',
                'max:20',
                Rule::unique('grados', 'orden')->where('plan_estudio_id', $this->target()->id),
            ],
            'nombre' => ['required', 'string', 'max:60'],
            'nombre_corto' => ['required', 'string', 'max:20'],
            'es_egreso' => ['sometimes', 'boolean'],
        ];
    }
}
