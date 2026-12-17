<?php

namespace App\Http\Resources\Academico;

use App\Models\Academico\Asignacion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Asignación profesor–materia–sección (docs/fases/fase-2-academico.md §4.3).
 *
 * @mixin Asignacion
 */
class AsignacionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'seccion_id' => $this->seccion_id,
            'materia_id' => $this->materia_id,
            'profesor_id' => $this->profesor_id,
            'materia' => $this->whenLoaded('materia', fn () => [
                'id' => $this->materia->id,
                'codigo' => $this->materia->codigo,
                'nombre' => $this->materia->nombre,
                'nombre_corto' => $this->materia->nombre_corto,
                'es_pasantia' => (bool) $this->materia->es_pasantia,
            ]),
            'profesor' => $this->whenLoaded('profesor', fn () => [
                'id' => $this->profesor->id,
                'name' => $this->profesor->name,
                'username' => $this->profesor->username,
                'deleted_at' => $this->profesor->deleted_at?->toJSON(),
            ]),
        ];
    }
}
