<?php

namespace App\Http\Resources\Finanzas;

use App\Models\Finanzas\TasaCambio;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin TasaCambio */
class TasaCambioResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'moneda_origen' => $this->moneda_origen,
            'tasa_x10000' => $this->tasa_x10000,
            'tasa' => $this->tasaDecimal(),
            'fecha_valor' => $this->fecha_valor->toDateString(),
            'origen' => $this->origen->value,
            'observacion' => $this->observacion,
            'registrada_por' => $this->whenLoaded('registradaPor', fn () => $this->registradaPor ? [
                'id' => $this->registradaPor->id,
                'name' => $this->registradaPor->name,
                'username' => $this->registradaPor->username,
            ] : null),
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
