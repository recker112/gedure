<?php

namespace App\Http\Requests\Usuarios\Importaciones;

use App\Enums\Usuarios\EstadoFilaImportacion;
use Illuminate\Validation\Rule;

/** Filtros y paginación de `GET /importaciones/{id}/filas`. */
class IndexFilasImportacionRequest extends ImportacionTargetRequest
{
    public const POR_PAGINA = 25;

    public const MAX_POR_PAGINA = 100;

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'estado' => ['sometimes', 'nullable', Rule::enum(EstadoFilaImportacion::class)],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:'.self::MAX_POR_PAGINA],
        ];
    }
}
