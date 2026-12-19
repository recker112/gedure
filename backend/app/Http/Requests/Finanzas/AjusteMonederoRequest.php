<?php

namespace App\Http\Requests\Finanzas;

use App\Enums\Finanzas\DireccionMovimiento;
use App\Enums\Finanzas\Moneda;
use App\Support\Dinero;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AjusteMonederoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'direccion' => ['required', Rule::enum(DireccionMovimiento::class)],
            'moneda_recibida' => ['sometimes', 'nullable', Rule::enum(Moneda::class)],
            'monto' => ['sometimes', 'nullable', 'string', 'regex:'.Dinero::REGEX_MONTO],
            'monto_recibido' => ['sometimes', 'nullable', 'string', 'regex:'.Dinero::REGEX_MONTO],
            'tasa_bcv' => ['sometimes', 'nullable', 'string', 'regex:'.Dinero::REGEX_TASA],
            'descripcion' => ['required', 'string', 'max:255'],
            'referencia' => ['nullable', 'string', 'max:80'],
            'auto_aplicar_deudas' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareForValidation(): void
    {
        foreach (['monto', 'monto_recibido', 'tasa_bcv'] as $campo) {
            if ($this->has($campo) && is_scalar($this->input($campo))) {
                $texto = trim((string) $this->input($campo));
                $this->merge([$campo => $texto === '' ? null : str_replace(',', '.', $texto)]);
            }
        }
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'monto.regex' => __('finanzas.monto_invalido'),
            'monto_recibido.regex' => __('finanzas.monto_invalido'),
            'tasa_bcv.regex' => __('finanzas.tasa_invalida'),
        ];
    }
}
