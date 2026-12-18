<?php

namespace App\Http\Requests\Documentos\Oficiales;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Emisión de Constancia de Estudios (`POST /documentos/oficiales/constancia-estudios`).
 */
class EmitirConstanciaEstudiosRequest extends FormRequest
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
            'periodo_escolar_id' => ['required', 'integer', 'exists:periodos_escolares,id'],
            'destinatario' => ['nullable', 'string', 'max:120'],
            'motivo' => ['nullable', 'string', 'max:200'],
            'fecha_emision' => ['nullable', 'date'],
        ];
    }
}
