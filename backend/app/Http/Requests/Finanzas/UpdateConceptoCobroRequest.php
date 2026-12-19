<?php

namespace App\Http\Requests\Finanzas;

use App\Enums\Academico\NivelEducativo;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\TipoConcepto;
use App\Support\Dinero;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateConceptoCobroRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'nombre' => ['sometimes', 'required', 'string', 'max:120'],
            'tipo' => ['sometimes', 'required', Rule::enum(TipoConcepto::class)],
            'moneda' => ['sometimes', 'required', Rule::enum(Moneda::class)],
            'monto' => [
                'sometimes',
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
            'aplica_becados' => ['sometimes', 'boolean'],
            'nivel' => ['nullable', Rule::enum(NivelEducativo::class)],
            'plan_estudio_id' => ['nullable', 'integer', 'exists:planes_estudio,id'],
            'activo' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('monto') && is_scalar($this->input('monto'))) {
            $this->merge([
                'monto' => str_replace(',', '.', trim((string) $this->input('monto'))),
            ]);
        }
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'monto.regex' => __('finanzas.monto_invalido'),
        ];
    }
}
