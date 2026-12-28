<?php

namespace App\Http\Resources\Notas;

use App\Models\Notas\EvaluacionParcial;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Evaluación parcial del cuaderno opcional (`evaluaciones_parciales`,
 * docs/fases/fase-3-notas.md §4.2).
 *
 * @mixin EvaluacionParcial
 */
class EvaluacionParcialResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'seccion_id' => $this->seccion_id,
            'materia_id' => $this->materia_id,
            'lapso_id' => $this->lapso_id,
            'titulo' => $this->titulo,
            'fecha' => $this->fecha?->toDateString(),
            'porcentaje' => $this->porcentaje,
            'orden' => $this->orden,
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
