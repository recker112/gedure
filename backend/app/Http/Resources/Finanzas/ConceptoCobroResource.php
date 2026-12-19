<?php

namespace App\Http\Resources\Finanzas;

use App\Models\Finanzas\ConceptoCobro;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ConceptoCobro */
class ConceptoCobroResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'tipo' => $this->tipo->value,
            'moneda' => $this->moneda->value,
            'monto_centavos' => $this->monto_centavos,
            'monto' => $this->montoDecimal(),
            'aplica_becados' => $this->aplica_becados,
            'nivel' => $this->nivel?->value,
            'plan_estudio_id' => $this->plan_estudio_id,
            'plan_estudio' => $this->whenLoaded('planEstudio', fn () => $this->planEstudio ? [
                'id' => $this->planEstudio->id,
                'nombre' => $this->planEstudio->nombre,
                'nivel' => $this->planEstudio->nivel->value,
                'codigo_ministerio' => $this->planEstudio->codigo_ministerio,
            ] : null),
            'activo' => $this->activo,
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
