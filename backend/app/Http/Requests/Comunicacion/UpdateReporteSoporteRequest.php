<?php

namespace App\Http\Requests\Comunicacion;

use App\Enums\Comunicacion\EstadoSoporte;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateReporteSoporteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'estado' => ['required', Rule::enum(EstadoSoporte::class)],
            'respuesta' => ['nullable', 'string', 'max:5000'],
            'enviar_correo' => ['sometimes', 'boolean'],
        ];
    }
}
