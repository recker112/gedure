<?php

namespace App\Http\Resources\Preseleccion;

use App\Models\Preseleccion\SolicitudPreseleccion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Respuesta pública de consulta de estado (`POST /publico/preseleccion/consultar`).
 * Nunca expone `observaciones_internas`, correos, teléfonos ni direcciones.
 *
 * @mixin SolicitudPreseleccion
 */
class ConsultaSolicitudPublicaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'codigo' => $this->codigo,
            'estado' => $this->estado->value,
            'estado_label' => $this->estado->label(),
            'convocatoria_titulo' => $this->convocatoria?->titulo,
            'periodo_nombre' => $this->convocatoria?->periodoEscolar?->nombre,
            'grado_nombre' => $this->grado?->nombre,
            'plan_nombre' => $this->grado?->planEstudio?->nombre,
            'aspirante_nombres' => $this->aspirante_nombres,
            'cita_at' => $this->cita_at?->toIso8601String(),
            'cita_lugar' => $this->cita_lugar,
            'cita_notas' => $this->cita_notas,
            'mensaje_representante' => $this->mensaje_representante,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
