<?php

namespace App\Http\Resources\Finanzas;

use App\Models\Finanzas\DeudaAbono;
use App\Support\Dinero;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin DeudaAbono */
class DeudaAbonoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'deuda_id' => $this->deuda_id,
            'monedero_movimiento_id' => $this->monedero_movimiento_id,
            'origen' => $this->origen->value,
            'monto_deuda_centavos' => $this->monto_deuda_centavos,
            'monto_deuda' => Dinero::aDecimal($this->monto_deuda_centavos),
            'moneda_recibida' => $this->moneda_recibida->value,
            'monto_recibido_centavos' => $this->monto_recibido_centavos,
            'monto_recibido' => Dinero::aDecimal($this->monto_recibido_centavos),
            'tasa_bcv_x10000' => $this->tasa_bcv_x10000,
            'tasa_bcv' => $this->tasa_bcv_x10000 !== null ? Dinero::tasaADecimal($this->tasa_bcv_x10000) : null,
            'referencia' => $this->referencia,
            'observacion' => $this->observacion,
            'registrado_por' => $this->whenLoaded('registradoPor', fn () => $this->registradoPor ? [
                'id' => $this->registradoPor->id,
                'name' => $this->registradoPor->name,
                'username' => $this->registradoPor->username,
            ] : null),
            'anulado_at' => $this->anulado_at?->toJSON(),
            'created_at' => $this->created_at?->toJSON(),
        ];
    }
}
