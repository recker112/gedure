<?php

namespace App\Http\Requests\Academico\Planes;

use App\Enums\Academico\NivelEducativo;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * `GET /academico/planes-estudio`: filtros opcionales `activo` y `nivel`.
 */
class IndexPlanesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('activo') && is_string($this->input('activo'))) {
            $valor = filter_var($this->input('activo'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($valor !== null) {
                $this->merge(['activo' => $valor]);
            }
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'activo' => ['sometimes', 'nullable', 'boolean'],
            'nivel' => ['sometimes', 'nullable', Rule::enum(NivelEducativo::class)],
        ];
    }
}
