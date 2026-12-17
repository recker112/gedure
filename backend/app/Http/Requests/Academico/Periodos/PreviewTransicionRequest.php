<?php

namespace App\Http\Requests\Academico\Periodos;

use Illuminate\Validation\Rule;

/**
 * `GET /academico/periodos/{id}/transicion?periodo_destino_id=...`.
 */
class PreviewTransicionRequest extends PeriodoTargetRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'periodo_destino_id' => ['required', 'integer', Rule::exists('periodos_escolares', 'id')],
        ];
    }
}
