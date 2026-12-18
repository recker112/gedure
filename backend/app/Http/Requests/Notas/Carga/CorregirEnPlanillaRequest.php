<?php

namespace App\Http\Requests\Notas\Carga;

use App\Enums\Notas\NotaLiteral;
use App\Http\Requests\Notas\PlanillaTargetRequest;
use Illuminate\Validation\Rule;

/**
 * `POST /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/corregir`:
 * alta o corrección administrativa post-cierre para un estudiante de la planilla.
 */
class CorregirEnPlanillaRequest extends PlanillaTargetRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('motivo'))) {
            $this->merge(['motivo' => trim($this->input('motivo'))]);
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'inscripcion_id' => ['required', 'integer', 'min:1'],
            'nota_numerica' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:20'],
            'nota_literal' => ['sometimes', 'nullable', 'string', Rule::enum(NotaLiteral::class)],
            'descripcion' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'motivo' => ['required', 'string', 'min:5', 'max:255'],
        ];
    }
}
