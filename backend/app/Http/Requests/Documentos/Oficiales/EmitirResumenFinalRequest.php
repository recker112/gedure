<?php

namespace App\Http\Requests\Documentos\Oficiales;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Emisión en cola de Resumen Final de Evaluación (`POST /documentos/oficiales/resumen-final`).
 */
class EmitirResumenFinalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'seccion_id' => ['required', 'integer', 'exists:secciones,id'],
            'tipo_evaluacion' => ['sometimes', 'string', 'in:final,revision,materia_pendiente'],
            'mes_ano' => ['nullable', 'string', 'max:40'],
        ];
    }
}
