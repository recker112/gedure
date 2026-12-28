<?php

namespace App\Http\Requests\Academico\Planes;

use Illuminate\Validation\Rule;

/**
 * `PATCH /academico/grados/{id}`.
 */
class UpdateGradoRequest extends GradoTargetRequest
{
    protected function prepareForValidation(): void
    {
        $cambios = [];
        if ($this->has('nombre') && is_string($this->input('nombre'))) {
            $cambios['nombre'] = trim($this->input('nombre'));
        }
        if ($this->has('nombre_corto') && is_string($this->input('nombre_corto'))) {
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
                'sometimes',
                'required',
                'integer',
                'min:1',
                'max:20',
                Rule::unique('grados', 'orden')
                    ->where('plan_estudio_id', $this->target()->plan_estudio_id)
                    ->ignore($this->target()->id),
            ],
            'nombre' => ['sometimes', 'required', 'string', 'max:60'],
            'nombre_corto' => ['sometimes', 'required', 'string', 'max:20'],
            'es_egreso' => ['sometimes', 'boolean'],
        ];
    }
}
