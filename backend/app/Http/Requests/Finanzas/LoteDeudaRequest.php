<?php

namespace App\Http\Requests\Finanzas;

use App\Enums\Academico\NivelEducativo;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\TipoConcepto;
use App\Support\Dinero;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LoteDeudaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'periodo_escolar_id' => ['required', 'integer', 'exists:periodos_escolares,id'],
            'concepto_id' => ['nullable', 'integer', 'exists:conceptos_cobro,id'],
            'tipo' => ['required', Rule::enum(TipoConcepto::class)],
            'descripcion' => ['required', 'string', 'max:180'],
            'mes_correspondiente' => [
                'nullable',
                Rule::requiredIf(fn () => $this->input('tipo') === TipoConcepto::Mensualidad->value),
                'string',
                'regex:/^\d{4}-(0[1-9]|1[0-2])$/',
            ],
            'moneda' => ['required', Rule::enum(Moneda::class)],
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
            'fecha_emision' => ['required', 'date_format:Y-m-d'],
            'fecha_vencimiento' => ['required', 'date_format:Y-m-d', 'after_or_equal:fecha_emision'],
            'alcance' => ['required', 'array'],
            'alcance.tipo' => ['required', Rule::in(['periodo', 'plan', 'grado', 'seccion'])],
            'alcance.id' => [
                'nullable',
                Rule::requiredIf(fn () => in_array($this->input('alcance.tipo'), ['plan', 'grado', 'seccion'], true)),
                'integer',
                'min:1',
            ],
            'alcance.nivel' => ['nullable', Rule::enum(NivelEducativo::class)],
            'alcance.omitir_becados' => ['sometimes', 'boolean'],
            'alcance.auto_cobrar_monedero' => ['sometimes', 'boolean'],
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
        return [
            'monto.regex' => __('finanzas.monto_invalido'),
            'mes_correspondiente.required' => __('finanzas.lote_mes_requerido'),
            'alcance.id.required' => __('finanzas.lote_alcance_requerido'),
        ];
    }
}
