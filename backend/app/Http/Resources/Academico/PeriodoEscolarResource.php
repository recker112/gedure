<?php

namespace App\Http\Resources\Academico;

use App\Models\Academico\PeriodoEscolar;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Periodo escolar con sus lapsos y contadores (docs/fases/fase-2-academico.md §4.1).
 *
 * @mixin PeriodoEscolar
 */
class PeriodoEscolarResource extends JsonResource
{
    /** Relaciones a cargar en listado y ficha de periodos escolares. */
    public const RELACIONES = ['lapsos'];

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'fecha_inicio' => $this->fecha_inicio->toDateString(),
            'fecha_fin' => $this->fecha_fin->toDateString(),
            'estado' => $this->estado->value,
            'abierto_at' => $this->abierto_at?->toJSON(),
            'cerrado_at' => $this->cerrado_at?->toJSON(),
            'cerrado_por' => $this->cerrado_por,
            'secciones_count' => (int) ($this->secciones_count ?? 0),
            'inscripciones_count' => (int) ($this->inscripciones_count ?? 0),
            'inscripciones_activas_count' => (int) ($this->inscripciones_activas_count ?? 0),
            'lapsos' => $this->whenLoaded(
                'lapsos',
                fn () => LapsoResource::collection($this->lapsos)->resolve(),
            ),
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
