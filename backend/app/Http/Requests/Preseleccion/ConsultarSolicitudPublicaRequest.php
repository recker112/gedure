<?php

namespace App\Http\Requests\Preseleccion;

use App\Rules\Cedula;
use Illuminate\Foundation\Http\FormRequest;

class ConsultarSolicitudPublicaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $normalizado = [];

        if ($this->has('codigo') && is_string($this->input('codigo'))) {
            $normalizado['codigo'] = strtoupper(trim($this->input('codigo')));
        }
        if ($this->has('representante_cedula')) {
            $normalizado['representante_cedula'] = Cedula::normalizar($this->input('representante_cedula'));
        }

        if ($normalizado !== []) {
            $this->merge($normalizado);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'codigo' => ['required', 'string', 'max:20'],
            'representante_cedula' => ['required', 'string', 'max:15', new Cedula],
        ];
    }
}
