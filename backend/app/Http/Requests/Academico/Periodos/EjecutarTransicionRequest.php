<?php

namespace App\Http\Requests\Academico\Periodos;

use App\Enums\Academico\EstadoInscripcion;
use Illuminate\Validation\Rule;

/**
 * `POST /academico/periodos/{id}/transicion`: ejecuta las decisiones de promoción,
 * repetición, egreso o retiro hacia `periodo_destino_id`.
 */
class EjecutarTransicionRequest extends PeriodoTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        $resultados = [
            EstadoInscripcion::Promovida->value,
            EstadoInscripcion::Repitiente->value,
            EstadoInscripcion::Egresada->value,
            EstadoInscripcion::Retirada->value,
        ];

        return [
            'periodo_destino_id' => ['required', 'integer', Rule::exists('periodos_escolares', 'id')],
            'decisiones' => ['required', 'array', 'min:1', 'max:500'],
            'decisiones.*.inscripcion_id' => ['required', 'integer', 'distinct', 'min:1'],
            'decisiones.*.resultado' => ['required', 'string', Rule::in($resultados)],
            'decisiones.*.seccion_destino_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'decisiones.*.materias_pendientes' => ['sometimes', 'array', 'max:20'],
            'decisiones.*.materias_pendientes.*' => ['required', 'integer', Rule::exists('materias', 'id')],
        ];
    }
}
