<?php

namespace App\Http\Requests\Preseleccion;

use Illuminate\Foundation\Http\FormRequest;

class RechazarSolicitudRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'mensaje_representante' => ['required', 'string', 'max:2000'],
            'observaciones_internas' => ['nullable', 'string', 'max:2000'],
            'enviar_correo' => ['sometimes', 'boolean'],
        ];
    }
}
