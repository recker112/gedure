<?php

namespace App\Http\Resources\Academico;

use App\Models\Academico\MateriaPendiente;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Materia pendiente arrastrada en Media Técnica
 * (docs/fases/fase-2-academico.md §4.3).
 *
 * @mixin MateriaPendiente
 */
class MateriaPendienteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'inscripcion_id' => $this->inscripcion_id,
            'estudiante_id' => $this->estudiante_id,
            'materia_id' => $this->materia_id,
            'grado_origen_id' => $this->grado_origen_id,
            'estado' => $this->estado->value,
            'resuelta_at' => $this->resuelta_at?->toJSON(),
            'observaciones' => $this->observaciones,
            'materia' => $this->whenLoaded('materia', fn () => [
                'id' => $this->materia->id,
                'codigo' => $this->materia->codigo,
                'nombre' => $this->materia->nombre,
                'nombre_corto' => $this->materia->nombre_corto,
            ]),
            'grado_origen' => $this->whenLoaded('gradoOrigen', fn () => [
                'id' => $this->gradoOrigen->id,
                'orden' => $this->gradoOrigen->orden,
                'nombre' => $this->gradoOrigen->nombre,
                'nombre_corto' => $this->gradoOrigen->nombre_corto,
            ]),
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
