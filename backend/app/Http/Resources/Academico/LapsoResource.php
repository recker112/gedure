<?php

namespace App\Http\Resources\Academico;

use App\Models\Academico\Lapso;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Lapso de un periodo escolar (docs/fases/fase-2-academico.md §4.1).
 *
 * @mixin Lapso
 */
class LapsoResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'periodo_escolar_id' => $this->periodo_escolar_id,
            'numero' => $this->numero,
            'nombre' => $this->nombre,
            'fecha_inicio' => $this->fecha_inicio->toDateString(),
            'fecha_fin' => $this->fecha_fin->toDateString(),
            'estado' => $this->estado->value,
            'carga_abierta' => (bool) $this->carga_abierta,
            'activado_at' => $this->activado_at?->toJSON(),
            'cerrado_at' => $this->cerrado_at?->toJSON(),
            'cerrado_por' => $this->cerrado_por,
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
