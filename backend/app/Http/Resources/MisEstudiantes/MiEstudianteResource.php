<?php

namespace App\Http\Resources\MisEstudiantes;

use App\Enums\Usuarios\Parentesco;
use App\Http\Resources\Academico\InscripcionResource;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Vista reducida de un estudiante para su representante (`/mis-estudiantes`,
 * docs/fases/fase-1-usuarios.md §4.6): omite `observaciones` internas y, de los
 * demás representantes, solo expone nombre, parentesco y si es principal.
 *
 * @mixin Estudiante
 */
class MiEstudianteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $miParentesco = $this->pivot?->parentesco;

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
            'parentesco' => $miParentesco instanceof Parentesco ? $miParentesco->value : $miParentesco,
            'principal' => (bool) $this->pivot?->principal,
            'representantes' => $this->whenLoaded('representantes', fn () => $this->representantes->map(function (User $rep) {
                $parentesco = $rep->pivot?->parentesco;

                return [
                    'name' => $rep->name,
                    'parentesco' => $parentesco instanceof Parentesco ? $parentesco->value : $parentesco,
                    'principal' => (bool) $rep->pivot?->principal,
                ];
            })->values()->all()),
            'inscripcion_actual' => $this->whenLoaded(
                'inscripcionActual',
                fn () => $this->inscripcionActual !== null
                    ? InscripcionResource::resumenActual($this->inscripcionActual)
                    : null,
            ),
        ];
    }
}
