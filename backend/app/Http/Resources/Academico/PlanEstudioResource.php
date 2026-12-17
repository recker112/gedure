<?php

namespace App\Http\Resources\Academico;

use App\Models\Academico\PlanEstudio;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Plan de estudio con sus grados y pensum (docs/fases/fase-2-academico.md §4.2).
 *
 * @mixin PlanEstudio
 */
class PlanEstudioResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $pensumCount = $this->relationLoaded('grados')
            ? (int) $this->grados->sum(fn ($g) => $g->pensum_count ?? ($g->relationLoaded('pensum') ? $g->pensum->count() : 0))
            : null;

        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'codigo_ministerio' => $this->codigo_ministerio,
            'nivel' => $this->nivel->value,
            'escala' => $this->escala->value,
            'activo' => (bool) $this->activo,
            'pensum_count' => $this->when($pensumCount !== null, $pensumCount),
            'grados' => $this->whenLoaded(
                'grados',
                fn () => GradoResource::collection($this->grados)->resolve(),
            ),
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
