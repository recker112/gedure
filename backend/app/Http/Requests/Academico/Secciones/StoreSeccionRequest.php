<?php

namespace App\Http\Requests\Academico\Secciones;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * `POST /academico/secciones`: normaliza `letra` y `codigo` en mayúsculas.
 */
class StoreSeccionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $cambios = [];
        if (is_string($this->input('letra'))) {
            $cambios['letra'] = mb_strtoupper(trim($this->input('letra')));
        }
        if ($this->has('codigo') && is_string($this->input('codigo'))) {
            $codigo = mb_strtoupper(trim($this->input('codigo')));
            $cambios['codigo'] = $codigo === '' ? null : $codigo;
        }
        if ($cambios !== []) {
            $this->merge($cambios);
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'periodo_escolar_id' => ['required', 'integer', Rule::exists('periodos_escolares', 'id')],
            'grado_id' => ['required', 'integer', Rule::exists('grados', 'id')],
            'letra' => ['required', 'string', 'max:10'],
            'codigo' => ['sometimes', 'nullable', 'string', 'max:30'],
            'capacidad' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:500'],
            'docente_guia_id' => ['sometimes', 'nullable', 'integer', Rule::exists('users', 'id')],
        ];
    }
}
