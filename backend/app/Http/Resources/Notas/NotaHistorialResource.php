<?php

namespace App\Http\Resources\Notas;

use App\Models\Notas\NotaHistorial;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Entrada de bitácora inmutable de cambios de notas (`notas_historial`,
 * docs/fases/fase-3-notas.md §2.7 y §4.1).
 *
 * @mixin NotaHistorial
 */
class NotaHistorialResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'entidad_tipo' => $this->entidad_tipo,
            'entidad_id' => $this->entidad_id,
            'inscripcion_id' => $this->inscripcion_id,
            'materia_id' => $this->materia_id,
            'lapso_id' => $this->lapso_id,
            'accion' => $this->accion->value,
            'valor_anterior' => $this->valor_anterior,
            'valor_nuevo' => $this->valor_nuevo,
            'motivo' => $this->motivo,
            'actor' => $this->whenLoaded('actor', fn () => $this->actor !== null ? [
                'id' => $this->actor->id,
                'name' => $this->actor->name,
            ] : null),
            'estudiante' => $this->when(
                $this->relationLoaded('inscripcion') && $this->inscripcion->relationLoaded('estudiante'),
                fn () => [
                    'id' => $this->inscripcion->estudiante->id,
                    'cedula' => $this->inscripcion->estudiante->cedula,
                    'nombres' => $this->inscripcion->estudiante->nombres,
                    'apellidos' => $this->inscripcion->estudiante->apellidos,
                ],
            ),
            'materia' => $this->whenLoaded('materia', fn () => $this->materia !== null ? [
                'id' => $this->materia->id,
                'codigo' => $this->materia->codigo,
                'nombre' => $this->materia->nombre,
            ] : null),
            'lapso' => $this->whenLoaded('lapso', fn () => $this->lapso !== null ? [
                'id' => $this->lapso->id,
                'numero' => $this->lapso->numero,
                'nombre' => $this->lapso->nombre,
            ] : null),
            'created_at' => $this->created_at?->toJSON(),
        ];
    }
}
