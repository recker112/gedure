<?php

namespace App\Http\Resources\Academico;

use App\Models\Academico\Materia;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Materia del catálogo único del plantel (docs/fases/fase-2-academico.md §4.2).
 *
 * @mixin Materia
 */
class MateriaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'codigo' => $this->codigo,
            'nombre' => $this->nombre,
            'nombre_corto' => $this->nombre_corto,
            'area' => $this->area,
            'es_pasantia' => (bool) $this->es_pasantia,
            'activa' => (bool) $this->activa,
            'pensum_count' => $this->whenCounted('pensumMaterias'),
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
