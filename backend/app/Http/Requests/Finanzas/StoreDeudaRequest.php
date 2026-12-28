<?php

namespace App\Http\Requests\Finanzas;

use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\TipoConcepto;
use App\Support\Dinero;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDeudaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'concepto_id' => ['nullable', 'integer', 'exists:conceptos_cobro,id'],
            'periodo_escolar_id' => ['nullable', 'integer', 'exists:periodos_escolares,id'],
            'estudiante_id' => ['nullable', 'integer', 'exists:estudiantes,id'],
            'representante_id' => ['nullable', 'integer', 'exists:users,id'],
            'tipo' => ['required_without:concepto_id', Rule::enum(TipoConcepto::class)],
            'descripcion' => ['required_without:concepto_id', 'string', 'max:180'],
            'mes_correspondiente' => ['nullable', 'string', 'regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
            'moneda' => ['required_without:concepto_id', Rule::enum(Moneda::class)],
            'monto' => ['required_without:concepto_id', 'string', 'regex:'.Dinero::REGEX_MONTO],
            'descuento' => ['nullable', 'string', 'regex:'.Dinero::REGEX_MONTO],
            'motivo_ajuste' => ['nullable', 'string', 'max:255'],
            'fecha_emision' => ['required', 'date_format:Y-m-d'],
            'fecha_vencimiento' => ['required', 'date_format:Y-m-d', 'after_or_equal:fecha_emision'],
            'auto_cobrar_monedero' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareForValidation(): void
    {
        foreach (['monto', 'descuento'] as $campo) {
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
            'descuento.regex' => __('finanzas.monto_invalido'),
        ];
    }
}
