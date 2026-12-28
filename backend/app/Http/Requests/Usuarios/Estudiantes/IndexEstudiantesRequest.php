<?php

namespace App\Http\Requests\Usuarios\Estudiantes;

use App\Enums\Usuarios\EstadoEstudiante;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Filtros de `GET /estudiantes` y `GET /estudiantes/exportar`
 * (docs/fases/fase-1-usuarios.md §4.5).
 */
class IndexEstudiantesRequest extends FormRequest
{
    public const POR_PAGINA = 25;

    public const MAX_POR_PAGINA = 100;

    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        $estados = [...array_map(fn (EstadoEstudiante $e) => $e->value, EstadoEstudiante::cases()), 'todos'];

        return [
            'q' => ['nullable', 'string', 'max:100'],
            'estado' => ['nullable', 'string', Rule::in($estados)],
            'sin_representante' => ['nullable', 'boolean'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:'.self::MAX_POR_PAGINA],
        ];
    }
}
