<?php

namespace App\Http\Requests\Notas\Carga;

use App\Enums\Notas\NotaLiteral;
use App\Http\Requests\Notas\PlanillaTargetRequest;
use Illuminate\Validation\Rule;

/**
 * `PUT /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}`:
 * guardado en lote de notas de lapso.
 */
class GuardarNotasLapsoRequest extends PlanillaTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'notas' => ['required', 'array', 'min:1', 'max:200'],
            'notas.*.inscripcion_id' => ['required', 'integer', 'distinct', 'min:1'],
            'notas.*.nota_numerica' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:20'],
            'notas.*.nota_literal' => ['sometimes', 'nullable', 'string', Rule::enum(NotaLiteral::class)],
            'notas.*.descripcion' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }
}
