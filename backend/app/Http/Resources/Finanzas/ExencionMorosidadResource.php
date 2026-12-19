<?php

namespace App\Http\Resources\Finanzas;

use App\Models\Finanzas\ExencionMorosidad;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ExencionMorosidad */
class ExencionMorosidadResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'estudiante_id' => $this->estudiante_id,
            'estudiante' => $this->whenLoaded('estudiante', fn () => $this->estudiante ? [
                'id' => $this->estudiante->id,
                'cedula' => $this->estudiante->nacionalidad->value.'-'.$this->estudiante->cedula,
                'nombre' => $this->estudiante->nombreCompleto(),
            ] : null),
            'hasta_fecha' => $this->hasta_fecha?->toDateString(),
            'motivo' => $this->motivo,
            'activa' => $this->estaActiva(),
            'otorgada_por' => $this->whenLoaded('otorgadaPor', fn () => $this->otorgadaPor ? [
                'id' => $this->otorgadaPor->id,
                'name' => $this->otorgadaPor->name,
                'username' => $this->otorgadaPor->username,
            ] : null),
            'revocada_por' => $this->whenLoaded('revocadaPor', fn () => $this->revocadaPor ? [
                'id' => $this->revocadaPor->id,
                'name' => $this->revocadaPor->name,
                'username' => $this->revocadaPor->username,
            ] : null),
            'revocada_at' => $this->revocada_at?->toJSON(),
            'created_at' => $this->created_at?->toJSON(),
        ];
    }
}
