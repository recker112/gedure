<?php

namespace App\Http\Requests\Academico\Periodos;

use Illuminate\Validation\Rule;

/**
 * `POST /academico/periodos/{id}/copiar-secciones`: copia las secciones activas
 * de otro periodo escolar hacia el periodo `{id}` de forma idempotente.
 */
class CopiarSeccionesRequest extends PeriodoTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'periodo_origen_id' => ['required', 'integer', Rule::exists('periodos_escolares', 'id')],
            'incluir_docente_guia' => ['sometimes', 'boolean'],
            'incluir_asignaciones' => ['sometimes', 'boolean'],
        ];
    }
}
