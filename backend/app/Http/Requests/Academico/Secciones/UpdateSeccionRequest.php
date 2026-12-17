<?php

namespace App\Http\Requests\Academico\Secciones;

use Illuminate\Validation\Rule;

/**
 * `PATCH /academico/secciones/{id}`.
 */
class UpdateSeccionRequest extends SeccionTargetRequest
{
    protected function prepareForValidation(): void
    {
        $cambios = [];
        if ($this->has('letra') && is_string($this->input('letra'))) {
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
            'letra' => ['sometimes', 'required', 'string', 'max:10'],
            'codigo' => ['sometimes', 'nullable', 'string', 'max:30'],
            'capacidad' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:500'],
            'docente_guia_id' => ['sometimes', 'nullable', 'integer', Rule::exists('users', 'id')],
            'activa' => ['sometimes', 'boolean'],
        ];
    }
}
