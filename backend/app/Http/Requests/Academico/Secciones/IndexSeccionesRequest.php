<?php

namespace App\Http\Requests\Academico\Secciones;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * `GET /academico/secciones`: filtros `periodo_escolar_id`, `plan_estudio_id`,
 * `grado_id` y `q`.
 */
class IndexSeccionesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'periodo_escolar_id' => ['sometimes', 'nullable', 'integer', Rule::exists('periodos_escolares', 'id')],
            'plan_estudio_id' => ['sometimes', 'nullable', 'integer', Rule::exists('planes_estudio', 'id')],
            'grado_id' => ['sometimes', 'nullable', 'integer', Rule::exists('grados', 'id')],
            'q' => ['sometimes', 'nullable', 'string', 'max:100'],
        ];
    }
}
