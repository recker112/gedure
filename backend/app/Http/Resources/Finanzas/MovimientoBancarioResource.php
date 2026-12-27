<?php

namespace App\Http\Resources\Finanzas;

use App\Models\Finanzas\MovimientoBancario;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin MovimientoBancario */
class MovimientoBancarioResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'cuenta_bancaria_id' => $this->cuenta_bancaria_id,
            'conciliacion_id' => $this->conciliacion_id,
            'fecha_movimiento' => $this->fecha_movimiento->toDateString(),
            'referencia' => $this->referencia,
            'referencia_secundaria' => $this->referencia_secundaria,
            'banco_origen_codigo' => $this->banco_origen_codigo,
            'monto_ves_centavos' => $this->monto_ves_centavos,
            'monto_ves' => $this->montoVesDecimal(),
            'descripcion' => $this->descripcion,
            'estado' => $this->estado->value,
            'motivo_ignorado' => $this->motivo_ignorado,
            'cuenta_bancaria' => $this->whenLoaded('cuentaBancaria', fn () => $this->cuentaBancaria ? [
                'id' => $this->cuentaBancaria->id,
                'banco_codigo' => $this->cuentaBancaria->banco_codigo,
                'banco_nombre' => $this->cuentaBancaria->banco_nombre,
                'numero_cuenta' => $this->cuentaBancaria->numero_cuenta,
            ] : null),
            'pago_reportado' => $this->whenLoaded('pagoReportado', fn () => $this->pagoReportado ? [
                'id' => $this->pagoReportado->id,
                'referencia' => $this->pagoReportado->referencia,
                'estado' => $this->pagoReportado->estado->value,
                'representante' => $this->pagoReportado->relationLoaded('representante') && $this->pagoReportado->representante ? [
                    'id' => $this->pagoReportado->representante->id,
                    'name' => $this->pagoReportado->representante->name,
                    'username' => $this->pagoReportado->representante->username,
                ] : null,
            ] : null),
            'created_at' => $this->created_at?->toJSON(),
        ];
    }
}
