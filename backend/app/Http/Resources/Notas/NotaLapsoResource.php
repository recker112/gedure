<?php

namespace App\Http\Resources\Notas;

use App\Models\Notas\NotaLapso;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Nota definitiva de lapso (`notas_lapso`, docs/fases/fase-3-notas.md §4.1).
 *
 * @mixin NotaLapso
 */
class NotaLapsoResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'inscripcion_id' => $this->inscripcion_id,
            'materia_id' => $this->materia_id,
            'lapso_id' => $this->lapso_id,
            'nota_numerica' => $this->nota_numerica,
            'nota_literal' => $this->nota_literal?->value,
            'descripcion' => $this->descripcion,
            'origen' => $this->origen->value,
            'cargada_por' => $this->whenLoaded('cargadaPor', fn () => $this->cargadaPor !== null ? [
                'id' => $this->cargadaPor->id,
                'name' => $this->cargadaPor->name,
            ] : null),
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
