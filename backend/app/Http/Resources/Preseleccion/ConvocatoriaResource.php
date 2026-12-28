<?php

namespace App\Http\Resources\Preseleccion;

use App\Models\Preseleccion\Convocatoria;
use App\Models\Preseleccion\ConvocatoriaCupo;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Convocatoria
 */
class ConvocatoriaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $aceptadasPorGrado = $this->getAttribute('aceptadas_por_grado');
        $resumenEstados = $this->getAttribute('resumen_estados');

        return [
            'id' => $this->id,
            'titulo' => $this->titulo,
            'descripcion' => $this->descripcion,
            'instrucciones' => $this->instrucciones,
            'estado' => $this->estado->value,
            'estado_label' => $this->estado->label(),
            'fecha_inicio' => $this->fecha_inicio?->format('Y-m-d'),
            'fecha_fin' => $this->fecha_fin?->format('Y-m-d'),
            'acepta_solicitudes' => $this->aceptaSolicitudesHoy(),
            'periodo_escolar' => $this->whenLoaded('periodoEscolar', fn () => $this->periodoEscolar ? [
                'id' => $this->periodoEscolar->id,
                'nombre' => $this->periodoEscolar->nombre,
                'estado' => $this->periodoEscolar->estado->value,
            ] : null),
            'creado_por' => $this->whenLoaded('creadoPor', fn () => $this->creadoPor ? [
                'id' => $this->creadoPor->id,
                'name' => $this->creadoPor->name,
                'username' => $this->creadoPor->username,
            ] : null),
            'actualizado_por' => $this->whenLoaded('actualizadoPor', fn () => $this->actualizadoPor ? [
                'id' => $this->actualizadoPor->id,
                'name' => $this->actualizadoPor->name,
                'username' => $this->actualizadoPor->username,
            ] : null),
            'total_solicitudes' => (int) ($this->total_solicitudes ?? 0),
            'grados_activos_count' => (int) ($this->grados_activos_count ?? 0),
            'pendientes_count' => (int) ($this->pendientes_count ?? 0),
            'aceptadas_count' => (int) ($this->aceptadas_count ?? 0),
            'resumen_estados' => $this->when(is_array($resumenEstados), $resumenEstados),
            'cupos' => $this->whenLoaded('cupos', function () use ($aceptadasPorGrado) {
                $mapaAceptadas = is_array($aceptadasPorGrado) ? $aceptadasPorGrado : [];

                return $this->cupos
                    ->sort(fn (ConvocatoriaCupo $a, ConvocatoriaCupo $b) => [
                        $a->grado?->plan_estudio_id ?? 0,
                        $a->grado?->orden ?? 0,
                    ] <=> [
                        $b->grado?->plan_estudio_id ?? 0,
                        $b->grado?->orden ?? 0,
                    ])
                    ->values()
                    ->map(fn (ConvocatoriaCupo $cupo) => [
                        'grado_id' => $cupo->grado_id,
                        'grado_nombre' => $cupo->grado?->nombre,
                        'grado_corto' => $cupo->grado?->nombre_corto,
                        'grado_orden' => $cupo->grado?->orden,
                        'plan_estudio_id' => $cupo->grado?->plan_estudio_id,
                        'plan_nombre' => $cupo->grado?->planEstudio?->nombre,
                        'plan_nivel' => $cupo->grado?->planEstudio?->nivel?->value,
                        'cupos' => $cupo->cupos,
                        'activo' => (bool) $cupo->activo,
                        'aceptadas_count' => (int) ($mapaAceptadas[$cupo->grado_id] ?? 0),
                    ])
                    ->all();
            }),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
