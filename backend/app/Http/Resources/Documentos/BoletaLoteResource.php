<?php

namespace App\Http\Resources\Documentos;

use App\Models\Documentos\BoletaLote;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Lote en cola de generación de boletas PDF por sección
 * (docs/fases/fase-4-documentos.md §7.2).
 *
 * @mixin BoletaLote
 */
class BoletaLoteResource extends JsonResource
{
    public const RELACIONES = ['solicitadoPor:id,name'];

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'seccion_id' => $this->seccion_id,
            'periodo_escolar_id' => $this->periodo_escolar_id,
            'lapso_hasta' => $this->lapso_hasta,
            'estado' => $this->estado->value,
            'en_curso' => $this->estado->estaEnCurso(),
            'publicar_al_terminar' => (bool) $this->publicar_al_terminar,
            'observacion' => $this->observacion,
            'total' => $this->total,
            'procesadas' => $this->procesadas,
            'fallidas' => $this->fallidas,
            'error' => $this->error,
            'solicitado_por' => $this->whenLoaded(
                'solicitadoPor',
                fn () => $this->solicitadoPor ? [
                    'id' => $this->solicitadoPor->id,
                    'name' => $this->solicitadoPor->name,
                ] : null,
            ),
            'completado_at' => $this->completado_at?->toJSON(),
            'created_at' => $this->created_at?->toJSON(),
        ];
    }
}
