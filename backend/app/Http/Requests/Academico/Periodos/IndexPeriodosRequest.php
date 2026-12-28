<?php

namespace App\Http\Requests\Academico\Periodos;

use App\Enums\Academico\EstadoPeriodo;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * `GET /academico/periodos`: filtro opcional por `estado`.
 */
class IndexPeriodosRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'estado' => ['sometimes', 'nullable', Rule::enum(EstadoPeriodo::class)],
        ];
    }
}
