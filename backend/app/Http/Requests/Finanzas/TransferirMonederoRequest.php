<?php

namespace App\Http\Requests\Finanzas;

use App\Support\Dinero;
use Illuminate\Foundation\Http\FormRequest;

class TransferirMonederoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'origen_user_id' => ['required', 'integer', 'min:1'],
            'destino_user_id' => ['required', 'integer', 'min:1'],
            'monto' => [
                'required',
                'string',
                'regex:'.Dinero::REGEX_MONTO,
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (! is_string($value)) {
                        return;
                    }

                    try {
                        if (Dinero::desdeDecimal($value) <= 0) {
                            $fail(__('finanzas.monto_invalido'));
                        }
                    } catch (\InvalidArgumentException) {
                        $fail(__('finanzas.monto_invalido'));
                    }
                },
            ],
            'descripcion' => ['nullable', 'string', 'max:255'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('monto') && is_scalar($this->input('monto'))) {
            $this->merge(['monto' => str_replace(',', '.', trim((string) $this->input('monto')))]);
        }
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['monto.regex' => __('finanzas.monto_invalido')];
    }
}
