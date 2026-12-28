<?php

namespace App\Http\Resources\Preseleccion;

use App\Enums\Academico\NivelEducativo;
use App\Models\Preseleccion\Convocatoria;
use App\Models\Preseleccion\ConvocatoriaCupo;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Representación pública de la convocatoria abierta. Nunca expone conteos
 * internos de solicitudes ni cupos exactos.
 *
 * @mixin Convocatoria
 */
class ConvocatoriaPublicaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'titulo' => $this->titulo,
            'descripcion' => $this->descripcion,
            'instrucciones' => $this->instrucciones,
            'fecha_inicio' => $this->fecha_inicio?->format('Y-m-d'),
            'fecha_fin' => $this->fecha_fin?->format('Y-m-d'),
            'acepta_solicitudes' => $this->aceptaSolicitudesHoy(),
            'periodo_escolar' => $this->periodoEscolar ? [
                'id' => $this->periodoEscolar->id,
                'nombre' => $this->periodoEscolar->nombre,
            ] : null,
            'grados' => $this->cupos
                ->where('activo', true)
                ->values()
                ->map(fn (ConvocatoriaCupo $cupo) => [
                    'grado_id' => $cupo->grado_id,
                    'nombre' => $cupo->grado?->nombre,
                    'nombre_corto' => $cupo->grado?->nombre_corto,
                    'orden' => $cupo->grado?->orden,
                    'plan_estudio_id' => $cupo->grado?->plan_estudio_id,
                    'plan_nombre' => $cupo->grado?->planEstudio?->nombre,
                    'nivel' => $cupo->grado?->planEstudio?->nivel?->value,
                    'requiere_cedula_aspirante' => $cupo->grado?->planEstudio?->nivel === NivelEducativo::MediaTecnica,
                ])
                ->all(),
        ];
    }
}
