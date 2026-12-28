<?php

namespace App\Http\Requests\Academico\Planes;

use Illuminate\Validation\Rule;

/**
 * `PATCH /academico/materias/{id}`.
 */
class UpdateMateriaRequest extends MateriaTargetRequest
{
    protected function prepareForValidation(): void
    {
        $cambios = [];
        if ($this->has('codigo') && is_string($this->input('codigo'))) {
            $cambios['codigo'] = mb_strtoupper(trim($this->input('codigo')));
        }
        if ($this->has('nombre') && is_string($this->input('nombre'))) {
            $cambios['nombre'] = trim($this->input('nombre'));
        }
        if ($this->has('nombre_corto') && is_string($this->input('nombre_corto'))) {
            $cambios['nombre_corto'] = trim($this->input('nombre_corto'));
        }
        if ($this->has('area') && is_string($this->input('area'))) {
            $area = trim($this->input('area'));
            $cambios['area'] = $area === '' ? null : $area;
        }
        if ($cambios !== []) {
            $this->merge($cambios);
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'codigo' => [
                'sometimes',
                'required',
                'string',
                'max:20',
                'ascii',
                Rule::unique('materias', 'codigo')->ignore($this->target()->id),
            ],
            'nombre' => [
                'sometimes',
                'required',
                'string',
                'max:120',
                Rule::unique('materias', 'nombre')->ignore($this->target()->id),
            ],
            'nombre_corto' => ['sometimes', 'required', 'string', 'max:40'],
            'area' => ['sometimes', 'nullable', 'string', 'max:80'],
            'es_pasantia' => ['sometimes', 'boolean'],
            'activa' => ['sometimes', 'boolean'],
        ];
    }
}
