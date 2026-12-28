<?php

namespace App\Http\Requests\Finanzas;

use Illuminate\Foundation\Http\FormRequest;

class AprobarPagoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('tasa_bcv'))) {
            $limpia = str_replace(',', '.', trim($this->input('tasa_bcv')));
            $this->merge(['tasa_bcv' => $limpia === '' ? null : $limpia]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'movimiento_bancario_id' => ['nullable', 'integer', 'exists:movimientos_bancarios,id'],
            'auto_aplicar_deudas' => ['nullable', 'boolean'],
            'tasa_bcv' => ['nullable', 'string', 'regex:/^\d+(\.\d{1,4})?$/'],
            'observacion' => ['nullable', 'string', 'max:255', 'required_without:movimiento_bancario_id'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'observacion.required_without' => __('finanzas.pago_observacion_requerida_sin_movimiento'),
        ];
    }
}
