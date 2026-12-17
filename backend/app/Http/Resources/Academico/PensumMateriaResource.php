<?php

namespace App\Http\Resources\Academico;

use App\Models\Academico\PensumMateria;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Entrada del pensum de un grado (docs/fases/fase-2-academico.md §4.2).
 *
 * @mixin PensumMateria
 */
class PensumMateriaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'grado_id' => $this->grado_id,
            'materia_id' => $this->materia_id,
            'orden' => $this->orden,
            'horas_semanales' => $this->horas_semanales,
            'obligatoria' => (bool) $this->obligatoria,
            'materia' => $this->whenLoaded(
                'materia',
                fn () => MateriaResource::make($this->materia)->resolve(),
            ),
        ];
    }
}
