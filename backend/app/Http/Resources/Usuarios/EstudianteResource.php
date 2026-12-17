<?php

namespace App\Http\Resources\Usuarios;

use App\Http\Resources\Academico\InscripcionResource;
use App\Models\Usuarios\Estudiante;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Estudiante en la administración (`/estudiantes`, docs/fases/fase-1-usuarios.md §4.5).
 *
 * @mixin Estudiante
 */
class EstudianteResource extends JsonResource
{
    /** Relaciones a cargar con `with()` en listado y ficha de estudiantes. */
    public const RELACIONES = [
        'representantes',
        'inscripcionActual.seccion.grado.planEstudio',
        'inscripcionActual.periodoEscolar',
    ];

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'cedula' => $this->cedula,
            'nacionalidad' => $this->nacionalidad->value,
            'nombres' => $this->nombres,
            'apellidos' => $this->apellidos,
            'fecha_nacimiento' => $this->fecha_nacimiento->toDateString(),
            'edad' => $this->fecha_nacimiento->age,
            'sexo' => $this->sexo->value,
            'estado_nacimiento' => $this->estado_nacimiento,
            'lugar_nacimiento' => $this->lugar_nacimiento,
            'lateralidad' => $this->lateralidad?->value,
            'direccion' => $this->direccion,
            'sector' => $this->sector?->value,
            'tipo_vivienda' => $this->tipo_vivienda?->value,
            'zona' => $this->zona?->value,
            'condicion_vivienda' => $this->condicion_vivienda?->value,
            'becado' => $this->becado,
            'alojado' => $this->alojado,
            'estado' => $this->estado->value,
            'observaciones' => $this->observaciones,
            'representantes' => $this->whenLoaded(
                'representantes',
                fn () => RepresentanteResource::collection($this->representantes)->resolve(),
            ),
            'inscripcion_actual' => $this->whenLoaded(
                'inscripcionActual',
                fn () => $this->inscripcionActual !== null
                    ? InscripcionResource::resumenActual($this->inscripcionActual)
                    : null,
            ),
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
