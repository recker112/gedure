<?php

namespace App\Http\Requests\Notas\Cierre;

use App\Enums\Notas\NotaLiteral;
use App\Http\Requests\Notas\SeccionNotasTargetRequest;
use Illuminate\Validation\Rule;

/**
 * `PUT /notas/secciones/{seccionId}/final-primaria`.
 */
class GuardarFinalPrimariaRequest extends SeccionNotasTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'calificaciones' => ['required', 'array', 'min:1', 'max:200'],
            'calificaciones.*.inscripcion_id' => ['required', 'integer', 'distinct', 'min:1'],
            'calificaciones.*.nota_literal' => ['required', 'string', Rule::enum(NotaLiteral::class)],
            'calificaciones.*.apreciacion_final' => ['required', 'string', 'min:5', 'max:3000'],
        ];
    }
}
