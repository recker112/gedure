<?php

namespace App\Http\Requests\MisFinanzas;

use App\Enums\Finanzas\MetodoPago;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMiPagoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $cambios = [];

        if (is_string($this->input('monto_ves'))) {
            $cambios['monto_ves'] = str_replace(',', '.', trim($this->input('monto_ves')));
        }

        if (is_string($this->input('referencia'))) {
            $cambios['referencia'] = trim($this->input('referencia'));
        }

        if (is_string($this->input('banco_origen_codigo'))) {
            $codigo = trim($this->input('banco_origen_codigo'));
            $cambios['banco_origen_codigo'] = $codigo === '' ? null : $codigo;
        }

        if ($this->has('auto_aplicar_deudas') && is_string($this->input('auto_aplicar_deudas'))) {
            $bool = filter_var($this->input('auto_aplicar_deudas'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($bool !== null) {
                $cambios['auto_aplicar_deudas'] = $bool;
            }
        }

        if ($cambios !== []) {
            $this->merge($cambios);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $tz = (string) config('app.school_timezone', 'America/Caracas');
        $hoy = CarbonImmutable::now($tz)->toDateString();

        return [
            'cuenta_bancaria_id' => ['required', 'integer', 'exists:cuentas_bancarias,id'],
            'metodo' => ['required', Rule::enum(MetodoPago::class)],
            'banco_origen_codigo' => ['required', 'digits:4', Rule::in(array_column((array) config('bancos_ve', []), 'codigo'))],
            'referencia' => ['required', 'string', 'min:6', 'max:80'],
            'monto_ves' => ['required', 'string', 'regex:/^\d+(\.\d{1,2})?$/'],
            'fecha_pago' => ['required', 'date_format:Y-m-d', 'before_or_equal:'.$hoy],
            'telefono_origen' => ['nullable', 'string', 'max:20'],
            'cedula_titular_origen' => ['nullable', 'string', 'max:20'],
            'observacion_representante' => ['nullable', 'string', 'max:255'],
            'auto_aplicar_deudas' => ['sometimes', 'boolean'],
            'comprobante' => ['nullable', 'file', 'max:5120', 'mimetypes:image/jpeg,image/png,image/webp,application/pdf'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'fecha_pago.before_or_equal' => __('finanzas.pago_fecha_futura'),
        ];
    }
}
