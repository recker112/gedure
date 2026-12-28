<?php

namespace App\Http\Requests\Finanzas;

use App\Enums\Finanzas\AlcanceBloqueo;
use App\Enums\Finanzas\Moneda;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateConfiguracionFinanzasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'moneda_defecto' => ['required', Rule::enum(Moneda::class)],
            'dia_vencimiento_mensualidad' => ['required', 'integer', 'min:1', 'max:28'],
            'generacion_mensual_activa' => ['required', 'boolean'],
            'dia_generacion_mensual' => ['required', 'integer', 'min:1', 'max:28'],
            'meses_generacion' => ['nullable', 'array'],
            'meses_generacion.*' => ['integer', 'min:1', 'max:12'],
            'auto_cobrar_mensualidad' => ['required', 'boolean'],
            'dias_gracia_mora' => ['required', 'integer', 'min:0', 'max:60'],
            'bloquear_boletas_por_mora' => ['required', 'boolean'],
            'umbral_deudas_vencidas_bloqueo' => ['required', 'integer', 'min:1', 'max:24'],
            'bloquear_alcance' => ['required', Rule::enum(AlcanceBloqueo::class)],
            'mensaje_bloqueo_boleta' => ['nullable', 'string', 'max:500'],
            'permitir_transferencia_monedero' => ['required', 'boolean'],
            'auto_aplicar_pagos_verificados' => ['sometimes', 'boolean'],
            'conciliacion_ventana_dias' => ['sometimes', 'integer', 'min:0', 'max:5'],
            'conciliacion_digitos_referencia' => ['sometimes', 'integer', 'in:0,4,5,6,7,8,9,10,11,12'],
        ];
    }
}
