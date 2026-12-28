<?php

namespace App\Http\Resources\Academico;

use App\Models\Academico\Seccion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Sección escolar con su grado, plan, docente guía, pensum y asignaciones
 * (docs/fases/fase-2-academico.md §4.3).
 *
 * @mixin Seccion
 */
class SeccionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'periodo_escolar_id' => $this->periodo_escolar_id,
            'grado_id' => $this->grado_id,
            'letra' => $this->letra,
            'codigo' => $this->codigo,
            'capacidad' => $this->capacidad,
            'docente_guia_id' => $this->docente_guia_id,
            'activa' => (bool) $this->activa,
            'periodo_escolar' => $this->whenLoaded('periodoEscolar', fn () => [
                'id' => $this->periodoEscolar->id,
                'nombre' => $this->periodoEscolar->nombre,
                'estado' => $this->periodoEscolar->estado->value,
            ]),
            'grado' => $this->whenLoaded('grado', fn () => [
                'id' => $this->grado->id,
                'plan_estudio_id' => $this->grado->plan_estudio_id,
                'orden' => $this->grado->orden,
                'nombre' => $this->grado->nombre,
                'nombre_corto' => $this->grado->nombre_corto,
                'es_egreso' => (bool) $this->grado->es_egreso,
            ]),
            'plan' => $this->when(
                $this->relationLoaded('grado') && $this->grado->relationLoaded('planEstudio'),
                fn () => [
                    'id' => $this->grado->planEstudio->id,
                    'nombre' => $this->grado->planEstudio->nombre,
                    'codigo_ministerio' => $this->grado->planEstudio->codigo_ministerio,
                    'nivel' => $this->grado->planEstudio->nivel->value,
                    'escala' => $this->grado->planEstudio->escala->value,
                ],
            ),
            'docente_guia' => $this->whenLoaded('docenteGuia', fn () => $this->docenteGuia !== null ? [
                'id' => $this->docenteGuia->id,
                'name' => $this->docenteGuia->name,
                'username' => $this->docenteGuia->username,
                'deleted_at' => $this->docenteGuia->deleted_at?->toJSON(),
            ] : null),
            'inscripciones_count' => (int) ($this->inscripciones_count ?? 0),
            'asignaciones_count' => $this->when(
                $this->asignaciones_count !== null || $this->relationLoaded('asignaciones'),
                fn () => (int) ($this->asignaciones_count ?? $this->asignaciones->count()),
            ),
            'pensum_count' => $this->when(
                $this->relationLoaded('grado') && ($this->grado->pensum_count !== null || $this->grado->relationLoaded('pensum')),
                fn () => (int) ($this->grado->pensum_count ?? $this->grado->pensum->count()),
            ),
            'pensum' => $this->when(
                $this->relationLoaded('grado') && $this->grado->relationLoaded('pensum'),
                fn () => PensumMateriaResource::collection($this->grado->pensum)->resolve(),
            ),
            'asignaciones' => $this->whenLoaded(
                'asignaciones',
                fn () => AsignacionResource::collection($this->asignaciones)->resolve(),
            ),
            'inscripciones' => $this->whenLoaded(
                'inscripciones',
                fn () => InscripcionResource::collection($this->inscripciones)->resolve(),
            ),
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
