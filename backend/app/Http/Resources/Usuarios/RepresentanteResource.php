<?php

namespace App\Http\Resources\Usuarios;

use App\Enums\Usuarios\Parentesco;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Vínculo de un representante visto desde la ficha o listado de un estudiante
 * (docs/fases/fase-1-usuarios.md §4.5).
 *
 * @mixin User
 */
class RepresentanteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $parentesco = $this->pivot?->parentesco;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'username' => $this->username,
            'email' => $this->email,
            'telefono' => $this->telefono,
            'estado' => $this->estado()->value,
            'parentesco' => $parentesco instanceof Parentesco ? $parentesco->value : $parentesco,
            'principal' => (bool) $this->pivot?->principal,
        ];
    }
}
