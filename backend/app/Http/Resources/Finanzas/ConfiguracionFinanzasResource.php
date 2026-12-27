<?php

namespace App\Http\Resources\Finanzas;

use App\Models\Finanzas\ConfiguracionFinanzas;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ConfiguracionFinanzas */
class ConfiguracionFinanzasResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'moneda_defecto' => $this->moneda_defecto->value,
            'dia_vencimiento_mensualidad' => $this->dia_vencimiento_mensualidad,
            'generacion_mensual_activa' => $this->generacion_mensual_activa,
            'dia_generacion_mensual' => $this->dia_generacion_mensual,
            'meses_generacion' => $this->meses_generacion,
            'auto_cobrar_mensualidad' => $this->auto_cobrar_mensualidad,
            'dias_gracia_mora' => $this->dias_gracia_mora,
            'bloquear_boletas_por_mora' => $this->bloquear_boletas_por_mora,
            'umbral_deudas_vencidas_bloqueo' => $this->umbral_deudas_vencidas_bloqueo,
            'bloquear_alcance' => $this->bloquear_alcance->value,
            'mensaje_bloqueo_boleta' => $this->mensaje_bloqueo_boleta,
            'permitir_transferencia_monedero' => $this->permitir_transferencia_monedero,
            'auto_aplicar_pagos_verificados' => $this->auto_aplicar_pagos_verificados,
            'conciliacion_ventana_dias' => $this->conciliacion_ventana_dias,
            'conciliacion_digitos_referencia' => $this->conciliacion_digitos_referencia,
            'actualizada_por' => $this->whenLoaded('actualizadaPor', fn () => $this->actualizadaPor ? [
                'id' => $this->actualizadaPor->id,
                'name' => $this->actualizadaPor->name,
                'username' => $this->actualizadaPor->username,
            ] : null),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
