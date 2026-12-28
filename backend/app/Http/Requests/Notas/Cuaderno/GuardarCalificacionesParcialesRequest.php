<?php

namespace App\Http\Requests\Notas\Cuaderno;

/**
 * `PUT /notas/cuaderno/evaluaciones/{id}/calificaciones`.
 */
class GuardarCalificacionesParcialesRequest extends EvaluacionParcialTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'calificaciones' => ['required', 'array', 'min:1', 'max:200'],
            'calificaciones.*.inscripcion_id' => ['required', 'integer', 'distinct', 'min:1'],
            'calificaciones.*.nota_numerica' => ['present', 'nullable', 'numeric', 'min:0', 'max:20'],
            'calificaciones.*.observacion' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }
}
