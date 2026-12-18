<?php

namespace App\Http\Requests\Documentos\Oficiales;

use App\Enums\Documentos\EstadoLoteDocumento;
use App\Enums\Documentos\TipoDocumentoOficial;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Filtros del historial de documentos oficiales emitidos (`GET /documentos/oficiales`).
 */
class IndexDocumentosOficialesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'tipo' => ['sometimes', 'nullable', Rule::enum(TipoDocumentoOficial::class)],
            'estado' => ['sometimes', 'nullable', Rule::enum(EstadoLoteDocumento::class)],
            'periodo_escolar_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'seccion_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'estudiante_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ];
    }
}
