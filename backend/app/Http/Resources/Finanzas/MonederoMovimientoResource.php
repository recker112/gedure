<?php

namespace App\Http\Resources\Finanzas;

use App\Models\Finanzas\MonederoMovimiento;
use App\Support\Dinero;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin MonederoMovimiento */
class MonederoMovimientoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tipo' => $this->tipo->value,
            'direccion' => $this->direccion->value,
            'monto_centavos' => $this->monto_centavos,
            'monto' => Dinero::aDecimal($this->monto_centavos),
            'saldo_anterior_centavos' => $this->saldo_anterior_centavos,
            'saldo_anterior' => Dinero::aDecimal($this->saldo_anterior_centavos),
            'saldo_posterior_centavos' => $this->saldo_posterior_centavos,
            'saldo_posterior' => Dinero::aDecimal($this->saldo_posterior_centavos),
            'moneda_recibida' => $this->moneda_recibida?->value,
            'monto_recibido_centavos' => $this->monto_recibido_centavos,
            'monto_recibido' => $this->monto_recibido_centavos !== null ? Dinero::aDecimal($this->monto_recibido_centavos) : null,
            'tasa_bcv_x10000' => $this->tasa_bcv_x10000,
            'tasa_bcv' => $this->tasa_bcv_x10000 !== null ? Dinero::tasaADecimal($this->tasa_bcv_x10000) : null,
            'deuda_id' => $this->deuda_id,
            'deuda' => $this->whenLoaded('deuda', fn () => $this->deuda ? [
                'id' => $this->deuda->id,
                'descripcion' => $this->deuda->descripcion,
                'tipo' => $this->deuda->tipo->value,
                'mes_correspondiente' => $this->deuda->mes_correspondiente,
            ] : null),
            'transferencia_par_id' => $this->transferencia_par_id,
            'contraparte' => $this->whenLoaded('contraparte', fn () => $this->contraparte ? [
                'id' => $this->contraparte->id,
                'name' => $this->contraparte->name,
                'username' => $this->contraparte->username,
            ] : null),
            'referencia' => $this->referencia,
            'descripcion' => $this->descripcion,
            'registrado_por' => $this->whenLoaded('registradoPor', fn () => $this->registradoPor ? [
                'id' => $this->registradoPor->id,
                'name' => $this->registradoPor->name,
                'username' => $this->registradoPor->username,
            ] : null),
            'created_at' => $this->created_at?->toJSON(),
        ];
    }
}
