<?php

namespace App\Http\Requests\Academico\Planes;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * `POST /academico/materias`: normaliza `codigo` a mayúsculas ASCII.
 */
class StoreMateriaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $cambios = [];
        if (is_string($this->input('codigo'))) {
            $cambios['codigo'] = mb_strtoupper(trim($this->input('codigo')));
        }
        if (is_string($this->input('nombre'))) {
            $cambios['nombre'] = trim($this->input('nombre'));
        }
        if (is_string($this->input('nombre_corto'))) {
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
            'codigo' => ['required', 'string', 'max:20', 'ascii', Rule::unique('materias', 'codigo')],
            'nombre' => ['required', 'string', 'max:120', Rule::unique('materias', 'nombre')],
            'nombre_corto' => ['required', 'string', 'max:40'],
            'area' => ['sometimes', 'nullable', 'string', 'max:80'],
            'es_pasantia' => ['sometimes', 'boolean'],
        ];
    }
}
