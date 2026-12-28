<?php

namespace App\Http\Requests\Documentos\Boletas;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Generación en lote de boletas PDF por sección o por periodo escolar
 * (docs/fases/fase-4-documentos.md §7.2).
 */
class GenerarBoletaLoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'lapso_hasta' => ['required', 'integer', 'in:1,2,3'],
            'observacion' => ['nullable', 'string', 'max:1000'],
            'publicar_al_terminar' => ['sometimes', 'boolean'],
        ];
    }
}
