<?php

namespace App\Http\Requests\Academico\Inscripciones;

use App\Enums\Academico\EstadoInscripcion;
use Illuminate\Validation\Rule;

/**
 * `PATCH /academico/inscripciones/{id}`.
 */
class UpdateInscripcionRequest extends InscripcionTargetRequest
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
            'seccion_id' => ['sometimes', 'required', 'integer', Rule::exists('secciones', 'id')],
            'estado' => ['sometimes', 'required', Rule::enum(EstadoInscripcion::class)],
            'numero_lista' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:999'],
            'observaciones' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }
}
