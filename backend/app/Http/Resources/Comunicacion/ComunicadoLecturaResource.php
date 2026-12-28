<?php

namespace App\Http\Resources\Comunicacion;

use App\Models\Comunicacion\ComunicadoLectura;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ComunicadoLectura
 */
class ComunicadoLecturaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user' => $this->relationLoaded('user') && $this->user !== null ? [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'username' => $this->user->username,
                'email' => $this->user->email,
            ] : null,
            'leido_at' => $this->leido_at?->toIso8601String(),
            'correo_enviado_at' => $this->correo_enviado_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
