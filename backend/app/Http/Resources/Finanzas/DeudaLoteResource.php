<?php

namespace App\Http\Resources\Finanzas;

use App\Models\Finanzas\DeudaLote;
use App\Support\Dinero;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin DeudaLote */
class DeudaLoteResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'periodo_escolar_id' => $this->periodo_escolar_id,
            'concepto_id' => $this->concepto_id,
            'origen' => $this->origen->value,
            'tipo' => $this->tipo->value,
            'descripcion' => $this->descripcion,
            'mes_correspondiente' => $this->mes_correspondiente,
            'moneda' => $this->moneda->value,
            'monto_centavos' => $this->monto_centavos,
            'monto' => Dinero::aDecimal($this->monto_centavos),
            'fecha_emision' => $this->fecha_emision->toDateString(),
            'fecha_vencimiento' => $this->fecha_vencimiento->toDateString(),
            'alcance' => $this->alcance,
            'estado' => $this->estado->value,
            'total_objetivo' => $this->total_objetivo,
            'creadas' => $this->creadas,
            'omitidas' => $this->omitidas,
            'fallidas' => $this->fallidas,
            'deudas_pagadas_count' => (int) ($this->deudas_pagadas_count ?? 0),
            'deudas_abiertas_count' => (int) ($this->deudas_abiertas_count ?? 0),
            'deudas_exoneradas_count' => (int) ($this->deudas_exoneradas_count ?? 0),
            'detalle_incidencias' => $this->detalle_incidencias ?? [],
            'error' => $this->error,
            'periodo' => $this->whenLoaded('periodoEscolar', fn () => $this->periodoEscolar ? [
                'id' => $this->periodoEscolar->id,
                'nombre' => $this->periodoEscolar->nombre,
            ] : null),
            'concepto' => $this->whenLoaded('concepto', fn () => $this->concepto ? [
                'id' => $this->concepto->id,
                'nombre' => $this->concepto->nombre,
            ] : null),
            'solicitado_por' => $this->whenLoaded('solicitadoPor', fn () => $this->solicitadoPor ? [
                'id' => $this->solicitadoPor->id,
                'name' => $this->solicitadoPor->name,
                'username' => $this->solicitadoPor->username,
            ] : null),
            'completado_at' => $this->completado_at?->toJSON(),
            'created_at' => $this->created_at?->toJSON(),
        ];
    }
}
