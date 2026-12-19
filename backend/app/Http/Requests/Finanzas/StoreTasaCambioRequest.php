<?php

namespace App\Http\Requests\Finanzas;

use App\Support\Dinero;
use Illuminate\Foundation\Http\FormRequest;

class StoreTasaCambioRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'tasa' => [
                'required',
                'string',
                'regex:'.Dinero::REGEX_TASA,
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (! is_string($value)) {
                        return;
                    }

                    try {
                        Dinero::tasaDesdeDecimal($value);
                    } catch (\InvalidArgumentException) {
                        $fail(__('finanzas.tasa_invalida'));
                    }
                },
            ],
            'fecha_valor' => ['required', 'date_format:Y-m-d'],
            'observacion' => ['nullable', 'string', 'max:255'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('tasa') && is_scalar($this->input('tasa'))) {
            $this->merge([
                'tasa' => str_replace(',', '.', trim((string) $this->input('tasa'))),
            ]);
        }
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'tasa.regex' => __('finanzas.tasa_invalida'),
        ];
    }
}
