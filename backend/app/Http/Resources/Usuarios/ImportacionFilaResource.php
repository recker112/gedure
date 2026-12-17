<?php

namespace App\Http\Resources\Usuarios;

use App\Models\Usuarios\ImportacionFila;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Representación JSON de una fila de importación (`ImportacionFila`,
 * docs/fases/fase-1-usuarios.md §2.6 y §4.7).
 *
 * @mixin ImportacionFila
 */
class ImportacionFilaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'numero' => $this->numero,
            'datos' => $this->datos,
            'estado' => $this->estado->value,
            'errores' => $this->errores,
            'resultado' => $this->resultado,
        ];
    }
}
