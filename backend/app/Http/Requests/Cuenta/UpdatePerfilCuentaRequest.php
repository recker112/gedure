<?php

namespace App\Http\Requests\Cuenta;

use App\Enums\Usuarios\Sexo;
use App\Rules\Direccion;
use App\Support\Telefono;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Actualización del perfil propio (`/cuenta/perfil`). `username` y `email` son
 * de solo lectura y los gestiona administración.
 */
class UpdatePerfilCuentaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $normalizado = [];

        if ($this->has('telefono')) {
            $normalizado['telefono'] = Telefono::normalizar($this->input('telefono'));
        }
        if ($this->has('direccion')) {
            $normalizado['direccion'] = Direccion::normalizar($this->input('direccion'));
        }

        if ($normalizado !== []) {
            $this->merge($normalizado);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'telefono' => ['nullable', 'string', 'regex:'.Telefono::REGEX],
            'direccion' => ['nullable', 'string', new Direccion],
            'sexo' => ['nullable', Rule::enum(Sexo::class)],
        ];
    }
}
