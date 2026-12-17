<?php

namespace App\Http\Requests\Academico\Planes;

use Illuminate\Foundation\Http\FormRequest;

/**
 * `GET /academico/materias`: filtros opcionales `q` y `activa`.
 */
class IndexMateriasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('activa') && is_string($this->input('activa'))) {
            $valor = filter_var($this->input('activa'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($valor !== null) {
                $this->merge(['activa' => $valor]);
            }
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'q' => ['sometimes', 'nullable', 'string', 'max:100'],
            'activa' => ['sometimes', 'nullable', 'boolean'],
        ];
    }
}
