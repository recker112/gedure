<?php

namespace App\Http\Resources\Finanzas;

use App\Models\Finanzas\PagoReportado;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin PagoReportado */
class PagoReportadoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'representante_id' => $this->representante_id,
            'cuenta_bancaria_id' => $this->cuenta_bancaria_id,
            'metodo' => $this->metodo->value,
            'banco_origen_codigo' => $this->banco_origen_codigo,
            'banco_origen_nombre' => $this->banco_origen_nombre,
            'referencia' => $this->referencia,
            'monto_ves_centavos' => $this->monto_ves_centavos,
            'monto_ves' => $this->montoVesDecimal(),
            'fecha_pago' => $this->fecha_pago->toDateString(),
            'telefono_origen' => $this->telefono_origen,
            'cedula_titular_origen' => $this->cedula_titular_origen,
            'observacion_representante' => $this->observacion_representante,
            'auto_aplicar_deudas' => $this->auto_aplicar_deudas,
            'tiene_comprobante' => $this->comprobante_ruta !== null && $this->comprobante_ruta !== '',
            'comprobante_nombre' => $this->comprobante_nombre,
            'comprobante_mime' => $this->comprobante_mime,
            'estado' => $this->estado->value,
            'tipo_verificacion' => $this->tipo_verificacion?->value,
            'movimiento_bancario_id' => $this->movimiento_bancario_id,
            'monedero_movimiento_id' => $this->monedero_movimiento_id,
            'tasa_bcv_x10000' => $this->tasa_bcv_x10000,
            'tasa_bcv' => $this->tasaBcvDecimal(),
            'monto_usd_acreditado_centavos' => $this->monto_usd_acreditado_centavos,
            'monto_usd_acreditado' => $this->montoUsdAcreditadoDecimal(),
            'motivo_revision' => $this->motivo_revision,
            'motivo_rechazo' => $this->motivo_rechazo,
            'representante' => $this->whenLoaded('representante', fn () => $this->representante ? [
                'id' => $this->representante->id,
                'name' => $this->representante->name,
                'username' => $this->representante->username,
                'email' => $this->representante->email,
            ] : null),
            'cuenta_bancaria' => $this->whenLoaded('cuentaBancaria', fn () => $this->cuentaBancaria ? [
                'id' => $this->cuentaBancaria->id,
                'banco_codigo' => $this->cuentaBancaria->banco_codigo,
                'banco_nombre' => $this->cuentaBancaria->banco_nombre,
                'numero_cuenta' => $this->cuentaBancaria->numero_cuenta,
            ] : null),
            'movimiento_bancario' => $this->whenLoaded('movimientoBancario', fn () => $this->movimientoBancario
                ? MovimientoBancarioResource::make($this->movimientoBancario)->resolve()
                : null),
            'verificado_por' => $this->whenLoaded('verificadoPor', fn () => $this->verificadoPor ? [
                'id' => $this->verificadoPor->id,
                'name' => $this->verificadoPor->name,
                'username' => $this->verificadoPor->username,
            ] : null),
            'verificado_at' => $this->verificado_at?->toJSON(),
            'created_at' => $this->created_at?->toJSON(),
        ];
    }
}
