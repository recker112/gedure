<?php

namespace App\Http\Requests\Auth;

use App\Enums\Usuarios\Sexo;
use App\Rules\Direccion;
use App\Support\Telefono;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/**
 * `POST /auth/activacion/{token}` `{password, password_confirmation, telefono,
 * sexo, direccion}`: la persona invitada completa sus datos de contacto y elige
 * su contraseña (`Password::defaults()` + confirmación).
 */
class ActivarCuentaRequest extends ActivacionTokenRequest
{
    /** Normaliza teléfono y dirección antes de validar. */
    protected function prepareForValidation(): void
    {
        $normalizado = [];

        if ($this->has('telefono')) {
            $normalizado['telefono'] = Telefono::normalizar($this->input('telefono'));
        }
        if ($this->has('direccion')) {
            $normalizado['direccion'] = Direccion::normalizar($this->input('direccion'));
        }

        $this->merge($normalizado);
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'password' => ['required', 'string', 'confirmed', Password::defaults()],
            'telefono' => ['required', 'string', 'regex:'.Telefono::REGEX],
            'sexo' => ['required', Rule::enum(Sexo::class)],
            'direccion' => ['required', 'string', new Direccion],
        ];
    }
}
