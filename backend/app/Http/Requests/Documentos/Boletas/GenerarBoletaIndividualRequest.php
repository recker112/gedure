<?php

namespace App\Http\Requests\Documentos\Boletas;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Generación o actualización inmediata de una boleta PDF individual
 * (docs/fases/fase-4-documentos.md §7.2).
 */
class GenerarBoletaIndividualRequest extends FormRequest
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
        ];
    }
}
