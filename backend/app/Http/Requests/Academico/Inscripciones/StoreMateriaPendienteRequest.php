<?php

namespace App\Http\Requests\Academico\Inscripciones;

use Illuminate\Validation\Rule;

/**
 * `POST /academico/inscripciones/{id}/materias-pendientes`.
 */
class StoreMateriaPendienteRequest extends InscripcionTargetRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('observaciones') && is_string($this->input('observaciones'))) {
            $obs = trim($this->input('observaciones'));
            $this->merge(['observaciones' => $obs === '' ? null : $obs]);
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'materia_id' => ['required', 'integer', Rule::exists('materias', 'id')],
            'grado_origen_id' => ['required', 'integer', Rule::exists('grados', 'id')],
            'observaciones' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }
}
