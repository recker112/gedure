<?php

namespace App\Http\Resources\Documentos;

use App\Models\Documentos\Boleta;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Boleta escolar acumulativa (docs/fases/fase-4-documentos.md §7.2).
 *
 * @mixin Boleta
 */
class BoletaResource extends JsonResource
{
    public const RELACIONES = ['generadaPor:id,name', 'publicadaPor:id,name'];

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'inscripcion_id' => $this->inscripcion_id,
            'seccion_id' => $this->seccion_id,
            'periodo_escolar_id' => $this->periodo_escolar_id,
            'lapso_hasta' => $this->lapso_hasta,
            'estado' => $this->estado->value,
            'observacion' => $this->observacion,
            'desactualizada' => (bool) ($this->getAttribute('desactualizada') ?? false),
            'generada_at' => $this->generada_at?->toJSON(),
            'publicada_at' => $this->publicada_at?->toJSON(),
            'generada_por' => $this->whenLoaded(
                'generadaPor',
                fn () => $this->generadaPor ? [
                    'id' => $this->generadaPor->id,
                    'name' => $this->generadaPor->name,
                ] : null,
            ),
            'publicada_por' => $this->whenLoaded(
                'publicadaPor',
                fn () => $this->publicadaPor ? [
                    'id' => $this->publicadaPor->id,
                    'name' => $this->publicadaPor->name,
                ] : null,
            ),
        ];
    }
}
