<?php

namespace App\Http\Resources\Documentos;

use App\Models\Documentos\DocumentoEmitido;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Documento oficial `.docx` emitido (docs/fases/fase-4-documentos.md §7.4).
 *
 * @mixin DocumentoEmitido
 */
class DocumentoEmitidoResource extends JsonResource
{
    public const RELACIONES = [
        'plantilla:id,nombre,es_personalizada',
        'periodoEscolar:id,nombre',
        'seccion:id,letra,grado_id',
        'seccion.grado:id,nombre',
        'estudiante:id,cedula,nacionalidad,nombres,apellidos',
        'emitidoPor:id,name',
    ];

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tipo' => $this->tipo->value,
            'tipo_label' => $this->tipo->label(),
            'estado' => $this->estado->value,
            'en_curso' => $this->estado->estaEnCurso(),
            'descargable' => $this->existeArchivo(),
            'nombre_descarga' => $this->nombre_descarga,
            'parametros' => $this->parametros,
            'error' => $this->error,
            'plantilla' => $this->whenLoaded(
                'plantilla',
                fn () => $this->plantilla ? [
                    'id' => $this->plantilla->id,
                    'nombre' => $this->plantilla->nombre,
                    'es_personalizada' => (bool) $this->plantilla->es_personalizada,
                ] : null,
            ),
            'periodo' => $this->whenLoaded(
                'periodoEscolar',
                fn () => $this->periodoEscolar ? [
                    'id' => $this->periodoEscolar->id,
                    'nombre' => $this->periodoEscolar->nombre,
                ] : null,
            ),
            'seccion' => $this->whenLoaded(
                'seccion',
                fn () => $this->seccion ? [
                    'id' => $this->seccion->id,
                    'letra' => $this->seccion->letra,
                    'grado' => $this->seccion->grado?->nombre,
                ] : null,
            ),
            'estudiante' => $this->whenLoaded(
                'estudiante',
                fn () => $this->estudiante ? [
                    'id' => $this->estudiante->id,
                    'cedula' => $this->estudiante->cedula,
                    'nacionalidad' => $this->estudiante->nacionalidad?->value,
                    'nombre_completo' => $this->estudiante->nombreCompleto(),
                ] : null,
            ),
            'emitido_por' => $this->whenLoaded(
                'emitidoPor',
                fn () => $this->emitidoPor ? [
                    'id' => $this->emitidoPor->id,
                    'name' => $this->emitidoPor->name,
                ] : null,
            ),
            'emitido_at' => $this->emitido_at?->toJSON(),
            'created_at' => $this->created_at?->toJSON(),
        ];
    }
}
