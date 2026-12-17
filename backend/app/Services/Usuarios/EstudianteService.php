<?php

namespace App\Services\Usuarios;

use App\Enums\Usuarios\EstadoEstudiante;
use App\Enums\Usuarios\Nacionalidad;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

/**
 * Alta, edición y eliminación de estudiantes (docs/fases/fase-1-usuarios.md §4.5).
 *
 * Los cambios de datos del estudiante no escriben bitácora propia en fase 1
 * (decisión 5); los vínculos iniciales con representantes sí escriben en la
 * bitácora de cada representante vía `RepresentacionService`.
 */
class EstudianteService
{
    public function __construct(private readonly RepresentacionService $representaciones) {}

    /**
     * `POST /estudiantes`: crea el estudiante y, si llegan `representantes`,
     * crea sus vínculos dentro de la misma transacción.
     *
     * @param  array<string, mixed>  $datos
     */
    public function crear(array $datos, User $actor): Estudiante
    {
        $representantes = $datos['representantes'] ?? [];
        $atributos = Arr::except($datos, ['representantes']);
        $atributos['nacionalidad'] = $atributos['nacionalidad'] ?? Nacionalidad::Venezolana->value;
        $atributos['estado'] = $atributos['estado'] ?? EstadoEstudiante::Activo->value;

        if ($atributos['nacionalidad'] === Nacionalidad::Extranjera->value) {
            $atributos['estado_nacimiento'] = null;
        }

        return DB::transaction(function () use ($atributos, $representantes, $actor) {
            $estudiante = Estudiante::create($atributos);

            if ($representantes !== []) {
                $this->representaciones->vincularIniciales($estudiante, $representantes, $actor);
            }

            return $estudiante;
        });
    }

    /**
     * `PATCH /estudiantes/{id}`: actualiza solo los campos enviados.
     *
     * @param  array<string, mixed>  $datos
     */
    public function actualizar(Estudiante $estudiante, array $datos): Estudiante
    {
        return DB::transaction(function () use ($estudiante, $datos) {
            $estudiante = Estudiante::query()->whereKey($estudiante->id)->lockForUpdate()->firstOrFail();

            $nacionalidad = $datos['nacionalidad'] ?? $estudiante->nacionalidad->value;
            if ($nacionalidad === Nacionalidad::Extranjera->value) {
                $datos['estado_nacimiento'] = null;
            }

            if ($datos !== []) {
                $estudiante->fill($datos)->save();
            }

            return $estudiante;
        });
    }

    /** `DELETE /estudiantes/{id}`: corrige un alta errónea (422 si ya tiene inscripciones). */
    public function eliminar(Estudiante $estudiante): void
    {
        DB::transaction(function () use ($estudiante) {
            $estudiante = Estudiante::query()->whereKey($estudiante->id)->lockForUpdate()->firstOrFail();

            if ($estudiante->inscripciones()->exists()) {
                throw new HttpResponseException(response()->json([
                    'status' => 422,
                    'msg' => __('academico.estudiante_con_historial_no_eliminable'),
                ], 422));
            }

            $estudiante->delete();
        });
    }
}
