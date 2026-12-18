<?php

namespace App\Http\Requests\Notas\Cierre;

use App\Http\Requests\Academico\Inscripciones\MateriaPendienteTargetRequest;

/**
 * `POST /notas/materias-pendientes/{id}/evaluaciones`: momento 1..4.
 */
class StoreEvaluacionPendienteRequest extends MateriaPendienteTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'momento' => ['required', 'integer', 'min:1', 'max:4'],
            'nota_numerica' => ['required', 'integer', 'min:1', 'max:20'],
            'fecha' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'observaciones' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }
}
