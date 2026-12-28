<?php

namespace App\Http\Requests\Preseleccion;

use Illuminate\Foundation\Http\FormRequest;

class CitarSolicitudRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'cita_at' => ['required', 'date'],
            'cita_lugar' => ['required', 'string', 'max:180'],
            'cita_notas' => ['nullable', 'string', 'max:2000'],
            'mensaje_representante' => ['nullable', 'string', 'max:2000'],
            'observaciones_internas' => ['nullable', 'string', 'max:2000'],
            'enviar_correo' => ['sometimes', 'boolean'],
        ];
    }
}
