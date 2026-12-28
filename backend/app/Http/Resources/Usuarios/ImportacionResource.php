<?php

namespace App\Http\Resources\Usuarios;

use App\Models\Usuarios\Importacion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Representación JSON de una importación (`Importacion`,
 * docs/fases/fase-1-usuarios.md §2.6 y §4.7).
 *
 * @mixin Importacion
 */
class ImportacionResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tipo' => $this->tipo->value,
            'estado' => $this->estado->value,
            'nombre_original' => $this->nombre_original,
            'user' => $this->user !== null
                ? ['id' => $this->user->id, 'name' => $this->user->name]
                : null,
            'opciones' => $this->opciones,
            'resumen' => $this->resumen,
            'error' => $this->error,
            'validada_at' => $this->validada_at?->toISOString(),
            'aplicada_at' => $this->aplicada_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
