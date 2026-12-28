<?php

namespace App\Http\Requests\Comunicacion;

use App\Support\Telefono;
use Illuminate\Foundation\Http\FormRequest;

class StoreContactoPublicoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $normalizado = [];

        if ($this->has('telefono_contacto') && is_string($this->input('telefono_contacto')) && trim($this->input('telefono_contacto')) !== '') {
            $normalizado['telefono_contacto'] = Telefono::normalizar($this->input('telefono_contacto'));
        }

        if ($normalizado !== []) {
            $this->merge($normalizado);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'nombre_contacto' => ['required', 'string', 'max:120'],
            'email_contacto' => ['required', 'string', 'email', 'max:150'],
            'telefono_contacto' => ['nullable', 'string', 'max:30'],
            'asunto' => ['required', 'string', 'max:120'],
            'mensaje' => ['required', 'string', 'max:5000'],
            // Campo honeypot: si llega con valor, el servicio descarta silenciosamente.
            'website' => ['nullable', 'string', 'max:255'],
        ];
    }
}
