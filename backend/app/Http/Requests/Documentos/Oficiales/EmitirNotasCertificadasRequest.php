<?php

namespace App\Http\Requests\Documentos\Oficiales;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Emisión de Certificación de Calificaciones / Notas Certificadas
 * (`POST /documentos/oficiales/notas-certificadas`).
 */
class EmitirNotasCertificadasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'estudiante_id' => ['required', 'integer', 'exists:estudiantes,id'],
            'periodo_ids' => ['sometimes', 'nullable', 'array'],
            'periodo_ids.*' => ['integer', 'exists:periodos_escolares,id'],
            'lugar_fecha' => ['nullable', 'string', 'max:120'],
        ];
    }
}
