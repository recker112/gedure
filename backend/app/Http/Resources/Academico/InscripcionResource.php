<?php

namespace App\Http\Resources\Academico;

use App\Models\Academico\Inscripcion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Inscripción de un estudiante en una sección
 * (docs/fases/fase-2-academico.md §4.3).
 *
 * @mixin Inscripcion
 */
class InscripcionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'periodo_escolar_id' => $this->periodo_escolar_id,
            'seccion_id' => $this->seccion_id,
            'estudiante_id' => $this->estudiante_id,
            'numero_lista' => $this->numero_lista,
            'estado' => $this->estado->value,
            'fecha_inscripcion' => $this->fecha_inscripcion->toDateString(),
            'inscrito_por' => $this->inscrito_por,
            'retirado_at' => $this->retirado_at?->toJSON(),
            'observaciones' => $this->observaciones,
            'estudiante' => $this->whenLoaded('estudiante', fn () => [
                'id' => $this->estudiante->id,
                'cedula' => $this->estudiante->cedula,
                'nacionalidad' => $this->estudiante->nacionalidad->value,
                'nombres' => $this->estudiante->nombres,
                'apellidos' => $this->estudiante->apellidos,
                'sexo' => $this->estudiante->sexo->value,
                'estado' => $this->estudiante->estado->value,
            ]),
            'materias_pendientes' => $this->whenLoaded(
                'materiasPendientes',
                fn () => MateriaPendienteResource::collection($this->materiasPendientes)->resolve(),
            ),
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }

    /**
     * Resumen compacto para `EstudianteResource` y `MiEstudianteResource`.
     *
     * @return array<string, mixed>
     */
    public static function resumenActual(Inscripcion $inscripcion): array
    {
        return [
            'id' => $inscripcion->id,
            'periodo_escolar_id' => $inscripcion->periodo_escolar_id,
            'periodo_nombre' => $inscripcion->periodoEscolar?->nombre,
            'seccion_id' => $inscripcion->seccion_id,
            'letra' => $inscripcion->seccion?->letra,
            'codigo' => $inscripcion->seccion?->codigo,
            'grado' => $inscripcion->seccion?->grado?->nombre,
            'grado_corto' => $inscripcion->seccion?->grado?->nombre_corto,
            'plan' => $inscripcion->seccion?->grado?->planEstudio?->nombre,
            'numero_lista' => $inscripcion->numero_lista,
            'estado' => $inscripcion->estado->value,
        ];
    }
}
