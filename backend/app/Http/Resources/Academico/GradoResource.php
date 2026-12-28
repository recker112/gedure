<?php

namespace App\Http\Resources\Academico;

use App\Models\Academico\Grado;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Grado o año de un plan de estudio (docs/fases/fase-2-academico.md §4.2).
 *
 * @mixin Grado
 */
class GradoResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'plan_estudio_id' => $this->plan_estudio_id,
            'orden' => $this->orden,
            'nombre' => $this->nombre,
            'nombre_corto' => $this->nombre_corto,
            'es_egreso' => (bool) $this->es_egreso,
            'pensum_count' => $this->when(
                $this->pensum_count !== null || $this->relationLoaded('pensum'),
                fn () => (int) ($this->pensum_count ?? $this->pensum->count()),
            ),
            'pensum' => $this->whenLoaded(
                'pensum',
                fn () => PensumMateriaResource::collection($this->pensum)->resolve(),
            ),
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
