<?php

namespace App\Http\Resources\Preseleccion;

use App\Models\Preseleccion\SolicitudPreseleccion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Representación administrativa completa de una solicitud de preselección.
 *
 * @mixin SolicitudPreseleccion
 */
class SolicitudPreseleccionResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $coincidencias = $this->getAttribute('coincidencias');
        $seccionesDisponibles = $this->getAttribute('secciones_disponibles');
        $cupoInfo = $this->getAttribute('cupo_info');

        return [
            'id' => $this->id,
            'codigo' => $this->codigo,
            'convocatoria_id' => $this->convocatoria_id,
            'grado_id' => $this->grado_id,
            'estado' => $this->estado->value,
            'estado_label' => $this->estado->label(),
            'es_terminal' => $this->estado->esTerminal(),

            // Aspirante
            'aspirante_nacionalidad' => $this->aspirante_nacionalidad->value,
            'aspirante_cedula' => $this->aspirante_cedula,
            'aspirante_nombres' => $this->aspirante_nombres,
            'aspirante_apellidos' => $this->aspirante_apellidos,
            'aspirante_nombre_completo' => $this->nombreCompletoAspirante(),
            'aspirante_fecha_nacimiento' => $this->aspirante_fecha_nacimiento?->format('Y-m-d'),
            'aspirante_sexo' => $this->aspirante_sexo->value,
            'aspirante_sexo_label' => $this->aspirante_sexo->label(),
            'aspirante_estado_nacimiento' => $this->aspirante_estado_nacimiento,
            'aspirante_lugar_nacimiento' => $this->aspirante_lugar_nacimiento,
            'aspirante_lateralidad' => $this->aspirante_lateralidad?->value,
            'aspirante_direccion' => $this->aspirante_direccion,
            'aspirante_sector' => $this->aspirante_sector?->value,
            'aspirante_tipo_vivienda' => $this->aspirante_tipo_vivienda?->value,
            'aspirante_zona' => $this->aspirante_zona?->value,
            'aspirante_condicion_vivienda' => $this->aspirante_condicion_vivienda?->value,
            'plantel_procedencia' => $this->plantel_procedencia,
            'ultimo_grado_cursado' => $this->ultimo_grado_cursado,
            'observaciones_postulante' => $this->observaciones_postulante,

            // Representante
            'representante_cedula' => $this->representante_cedula,
            'representante_nombre' => $this->representante_nombre,
            'representante_email' => $this->representante_email,
            'representante_telefono' => $this->representante_telefono,
            'representante_sexo' => $this->representante_sexo?->value,
            'representante_direccion' => $this->representante_direccion,
            'parentesco' => $this->parentesco->value,
            'parentesco_label' => $this->parentesco->label(),

            // Cita y notas
            'cita_at' => $this->cita_at?->toIso8601String(),
            'cita_lugar' => $this->cita_lugar,
            'cita_notas' => $this->cita_notas,
            'mensaje_representante' => $this->mensaje_representante,
            'observaciones_internas' => $this->observaciones_internas,
            'resuelta_at' => $this->resuelta_at?->toIso8601String(),

            // Relaciones
            'convocatoria' => $this->whenLoaded('convocatoria', fn () => $this->convocatoria ? [
                'id' => $this->convocatoria->id,
                'titulo' => $this->convocatoria->titulo,
                'periodo_escolar_id' => $this->convocatoria->periodo_escolar_id,
                'periodo_escolar' => $this->convocatoria->relationLoaded('periodoEscolar') && $this->convocatoria->periodoEscolar ? [
                    'id' => $this->convocatoria->periodoEscolar->id,
                    'nombre' => $this->convocatoria->periodoEscolar->nombre,
                    'estado' => $this->convocatoria->periodoEscolar->estado->value,
                ] : null,
            ] : null),
            'grado' => $this->whenLoaded('grado', fn () => $this->grado ? [
                'id' => $this->grado->id,
                'nombre' => $this->grado->nombre,
                'nombre_corto' => $this->grado->nombre_corto,
                'orden' => $this->grado->orden,
                'plan_estudio_id' => $this->grado->plan_estudio_id,
                'plan_estudio' => $this->grado->relationLoaded('planEstudio') && $this->grado->planEstudio ? [
                    'id' => $this->grado->planEstudio->id,
                    'nombre' => $this->grado->planEstudio->nombre,
                    'nivel' => $this->grado->planEstudio->nivel->value,
                ] : null,
            ] : null),
            'revisado_por' => $this->whenLoaded('revisadoPor', fn () => $this->revisadoPor ? [
                'id' => $this->revisadoPor->id,
                'name' => $this->revisadoPor->name,
                'username' => $this->revisadoPor->username,
            ] : null),
            'representante_user' => $this->whenLoaded('representanteUser', fn () => $this->representanteUser ? [
                'id' => $this->representanteUser->id,
                'name' => $this->representanteUser->name,
                'username' => $this->representanteUser->username,
                'email' => $this->representanteUser->email,
            ] : null),
            'estudiante' => $this->whenLoaded('estudiante', fn () => $this->estudiante ? [
                'id' => $this->estudiante->id,
                'cedula' => $this->estudiante->cedula,
                'nombres' => $this->estudiante->nombres,
                'apellidos' => $this->estudiante->apellidos,
            ] : null),
            'inscripcion' => $this->whenLoaded('inscripcion', fn () => $this->inscripcion ? [
                'id' => $this->inscripcion->id,
                'seccion_id' => $this->inscripcion->seccion_id,
                'numero_lista' => $this->inscripcion->numero_lista,
                'seccion' => $this->inscripcion->relationLoaded('seccion') && $this->inscripcion->seccion ? [
                    'id' => $this->inscripcion->seccion->id,
                    'letra' => $this->inscripcion->seccion->letra,
                    'codigo' => $this->inscripcion->seccion->codigo,
                ] : null,
            ] : null),

            // Contexto extra del detalle
            'coincidencias' => $this->when(is_array($coincidencias), $coincidencias),
            'secciones_disponibles' => $this->when(is_array($seccionesDisponibles), $seccionesDisponibles),
            'cupo_info' => $this->when(is_array($cupoInfo), $cupoInfo),

            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
