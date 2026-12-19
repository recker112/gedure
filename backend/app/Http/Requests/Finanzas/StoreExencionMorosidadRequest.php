<?php

namespace App\Http\Requests\Finanzas;

use Illuminate\Foundation\Http\FormRequest;

class StoreExencionMorosidadRequest extends FormRequest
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
            'hasta_fecha' => ['nullable', 'date_format:Y-m-d'],
            'motivo' => ['required', 'string', 'min:3', 'max:255'],
        ];
    }
}
