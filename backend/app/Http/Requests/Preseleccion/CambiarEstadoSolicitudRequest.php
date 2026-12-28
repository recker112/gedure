<?php

namespace App\Http\Requests\Preseleccion;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CambiarEstadoSolicitudRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'estado' => ['required', Rule::in(['pendiente', 'en_revision', 'lista_espera', 'cancelada'])],
            'mensaje_representante' => ['nullable', 'string', 'max:2000'],
            'observaciones_internas' => ['nullable', 'string', 'max:2000'],
            'enviar_correo' => ['sometimes', 'boolean'],
        ];
    }
}
