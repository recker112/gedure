<?php

namespace App\Http\Requests\Cuenta;

use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RequestEmailChangeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('email')) {
            $this->merge([
                'email' => mb_strtolower(trim((string) $this->input('email'))),
            ]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $user = $this->user();

        return [
            'current_password' => ['required', 'string', 'current_password'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user?->id),
                function (string $attribute, mixed $value, Closure $fail) use ($user): void {
                    if ($user !== null && mb_strtolower((string) $user->email) === $value) {
                        $fail('El nuevo correo debe ser diferente al actual.');
                    }
                },
            ],
        ];
    }
}
