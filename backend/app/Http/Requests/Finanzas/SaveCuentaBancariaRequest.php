<?php

namespace App\Http\Requests\Finanzas;

use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Enums\Finanzas\TipoCuentaBancaria;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class SaveCuentaBancariaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $cambios = [];

        if (is_string($this->input('banco_codigo'))) {
            $cambios['banco_codigo'] = trim($this->input('banco_codigo'));
        }

        if (is_string($this->input('numero_cuenta'))) {
            $cambios['numero_cuenta'] = preg_replace('/[\s-]+/', '', trim($this->input('numero_cuenta'))) ?? '';
        }

        if ($cambios !== []) {
            $this->merge($cambios);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'banco_codigo' => ['required', 'digits:4'],
            'banco_nombre' => ['required', 'string', 'max:120'],
            'titular' => ['required', 'string', 'max:150'],
            'rif_titular' => ['required', 'string', 'max:20'],
            'acepta_transferencia' => ['required', 'boolean'],
            'acepta_pago_movil' => ['required', 'boolean'],
            'numero_cuenta' => ['nullable', 'required_if:acepta_transferencia,true', 'regex:/^\d{20}$/'],
            'tipo_cuenta' => ['nullable', 'required_if:acepta_transferencia,true', Rule::enum(TipoCuentaBancaria::class)],
            'pago_movil_telefono' => ['nullable', 'required_if:acepta_pago_movil,true', 'string', 'max:20'],
            'pago_movil_documento' => ['nullable', 'required_if:acepta_pago_movil,true', 'string', 'max:20'],
            'parser_formato' => ['required', Rule::enum(FormatoEstadoCuenta::class)],
            'parser_config' => ['nullable', 'array'],
            'parser_config.delimitador' => ['sometimes', 'nullable', 'string', 'in:;,|,\t,,'],
            'parser_config.fila_encabezado' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:50'],
            'parser_config.formato_fecha' => ['sometimes', 'nullable', 'string', 'max:20'],
            'parser_config.codigos_credito' => ['sometimes', 'nullable', 'array'],
            'parser_config.codigos_credito.*' => ['string', 'max:20'],
            'parser_config.columnas' => ['sometimes', 'nullable', 'array'],
            'activa' => ['sometimes', 'boolean'],
            'instrucciones' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if (! $this->boolean('acepta_transferencia') && ! $this->boolean('acepta_pago_movil')) {
                    $validator->errors()->add('acepta_transferencia', __('finanzas.cuenta_bancaria_metodo_requerido'));
                }
            },
        ];
    }
}
