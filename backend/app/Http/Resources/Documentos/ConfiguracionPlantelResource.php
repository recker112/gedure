<?php

namespace App\Http\Resources\Documentos;

use App\Models\Documentos\ConfiguracionPlantel;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Configuración institucional del plantel (docs/fases/fase-4-documentos.md §7.1).
 *
 * @mixin ConfiguracionPlantel
 */
class ConfiguracionPlantelResource extends JsonResource
{
    public const RELACIONES = ['actualizadaPor:id,name'];

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'nombre_corto' => $this->nombre_corto,
            'codigo_dea' => $this->codigo_dea,
            'rif' => $this->rif,
            'dependencia' => $this->dependencia,
            'entidad_federal' => $this->entidad_federal,
            'municipio' => $this->municipio,
            'parroquia' => $this->parroquia,
            'ciudad' => $this->ciudad,
            'zona_educativa' => $this->zona_educativa,
            'direccion' => $this->direccion,
            'telefono' => $this->telefono,
            'correo' => $this->correo,
            'director_nombre' => $this->director_nombre,
            'director_cedula' => $this->director_cedula,
            'coordinador_evaluacion_nombre' => $this->coordinador_evaluacion_nombre,
            'coordinador_evaluacion_cedula' => $this->coordinador_evaluacion_cedula,
            'tiene_escudo_personalizado' => $this->tieneEscudoPersonalizado(),
            'tiene_escudo' => $this->rutaEscudoAbsoluta() !== null,
            'actualizada_por' => $this->whenLoaded(
                'actualizadaPor',
                fn () => $this->actualizadaPor ? [
                    'id' => $this->actualizadaPor->id,
                    'name' => $this->actualizadaPor->name,
                ] : null,
            ),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
