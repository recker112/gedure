<?php

namespace App\Http\Requests\Comunicacion;

use App\Enums\Comunicacion\CategoriaSoporte;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReporteAyudaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'categoria' => [
                'required',
                'string',
                Rule::in([
                    CategoriaSoporte::Error->value,
                    CategoriaSoporte::Duda->value,
                    CategoriaSoporte::Sugerencia->value,
                ]),
            ],
            'asunto' => ['required', 'string', 'max:120'],
            'mensaje' => ['required', 'string', 'max:5000'],
            'ruta_origen' => ['nullable', 'string', 'max:255'],
        ];
    }
}
