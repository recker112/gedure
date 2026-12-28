<?php

namespace App\Http\Requests\Academico\Inscripciones;

use App\Enums\Academico\EstadoMateriaPendiente;
use Illuminate\Validation\Rule;

/**
 * `PATCH /academico/materias-pendientes/{id}`.
 */
class UpdateMateriaPendienteRequest extends MateriaPendienteTargetRequest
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
            'estado' => ['sometimes', 'required', Rule::enum(EstadoMateriaPendiente::class)],
            'observaciones' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }
}
