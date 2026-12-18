<?php

namespace App\Services\Academico;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Usuarios\EstadoEstudiante;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Inscripciones de estudiantes en secciones (docs/fases/fase-2-academico.md §2.9 y §4.3).
 *
 * Un estudiante solo puede tener una inscripción por periodo escolar
 * (`UNIQUE (estudiante_id, periodo_escolar_id)`). El alta en bloque procesa
 * cada estudiante en su propia transacción y devuelve `{created, failed, msg}`.
 */
class InscripcionService
{
    /**
     * `POST /academico/secciones/{id}/inscripciones`: alta individual o en bloque.
     *
     * @param  list<int>  $estudianteIds
     * @return array{created: Collection<int, Inscripcion>, failed: list<array{estudiante_id: int, status: int, msg: string}>, msg: string}
     */
    public function inscribirEnBloque(
        Seccion $seccion,
        array $estudianteIds,
        ?string $fechaInscripcion,
        User $actor,
    ): array {
        $periodo = PeriodoEscolar::findOrFail($seccion->periodo_escolar_id);
        if ($periodo->estado === EstadoPeriodo::Cerrado) {
            $this->fallar('academico.inscripcion_periodo_cerrado');
        }
        if (! $seccion->activa) {
            $this->fallar('academico.inscripcion_seccion_inactiva');
        }

        $fecha = $fechaInscripcion ?? now(config('app.school_timezone'))->toDateString();
        $ids = array_values(array_unique(array_map('intval', $estudianteIds)));

        $creadas = [];
        $fallidas = [];

        foreach ($ids as $estudianteId) {
            $resultado = DB::transaction(function () use ($seccion, $estudianteId, $fecha, $actor) {
                $seccionLock = Seccion::query()->with('periodoEscolar')->whereKey($seccion->id)->lockForUpdate()->firstOrFail();

                if ($seccionLock->periodoEscolar->estado === EstadoPeriodo::Cerrado) {
                    return ['error' => [422, __('academico.inscripcion_periodo_cerrado')]];
                }

                $estudiante = Estudiante::query()->whereKey($estudianteId)->lockForUpdate()->first();
                if ($estudiante === null) {
                    return ['error' => [404, __('usuarios.estudiante_no_encontrado')]];
                }

                if ($estudiante->estado !== EstadoEstudiante::Activo) {
                    return ['error' => [422, __('academico.inscripcion_estudiante_no_activo')]];
                }

                $yaInscrito = Inscripcion::query()
                    ->where('estudiante_id', $estudiante->id)
                    ->where('periodo_escolar_id', $seccionLock->periodo_escolar_id)
                    ->exists();

                if ($yaInscrito) {
                    return ['error' => [422, __('academico.inscripcion_ya_inscrito_periodo')]];
                }

                $siguienteLista = ((int) Inscripcion::query()
                    ->where('seccion_id', $seccionLock->id)
                    ->where('estado', EstadoInscripcion::Activa)
                    ->max('numero_lista')) + 1;

                $inscripcion = Inscripcion::create([
                    'periodo_escolar_id' => $seccionLock->periodo_escolar_id,
                    'seccion_id' => $seccionLock->id,
                    'estudiante_id' => $estudiante->id,
                    'numero_lista' => $siguienteLista,
                    'estado' => EstadoInscripcion::Activa,
                    'fecha_inscripcion' => $fecha,
                    'inscrito_por' => $actor->id,
                ]);

                return ['inscripcion' => $inscripcion];
            });

            if (isset($resultado['error'])) {
                [$status, $msg] = $resultado['error'];
                $fallidas[] = [
                    'estudiante_id' => $estudianteId,
                    'status' => $status,
                    'msg' => $msg,
                ];
            } else {
                $creadas[] = $resultado['inscripcion'];
            }
        }

        $coleccion = (new Collection($creadas))->load([
            'estudiante',
            'materiasPendientes.materia',
            'materiasPendientes.gradoOrigen',
        ]);

        return [
            'created' => $coleccion,
            'failed' => $fallidas,
            'msg' => $this->mensajeBloque(count($creadas), count($fallidas)),
        ];
    }

    /**
     * `POST /academico/secciones/{id}/inscripciones/ordenar-lista`:
     * recalcula `numero_lista` (`1..N`) alfabéticamente por `(apellidos, nombres)`
     * sobre las inscripciones activas de la sección.
     *
     * @return Collection<int, Inscripcion>
     */
    public function ordenarLista(Seccion $seccion): Collection
    {
        return DB::transaction(function () use ($seccion) {
            $periodo = PeriodoEscolar::query()->whereKey($seccion->periodo_escolar_id)->lockForUpdate()->firstOrFail();
            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('academico.inscripcion_periodo_cerrado');
            }

            Seccion::query()->whereKey($seccion->id)->lockForUpdate()->firstOrFail();

            $activas = Inscripcion::query()
                ->select('inscripciones.*')
                ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
                ->where('inscripciones.seccion_id', $seccion->id)
                ->where('inscripciones.estado', EstadoInscripcion::Activa)
                ->orderBy('estudiantes.apellidos')
                ->orderBy('estudiantes.nombres')
                ->orderBy('inscripciones.id')
                ->lockForUpdate()
                ->get();

            foreach ($activas as $indice => $inscripcion) {
                $nuevoNumero = $indice + 1;
                if ($inscripcion->numero_lista !== $nuevoNumero) {
                    $inscripcion->forceFill(['numero_lista' => $nuevoNumero])->save();
                }
            }

            return $activas->load(['estudiante', 'materiasPendientes.materia', 'materiasPendientes.gradoOrigen']);
        });
    }

    /**
     * `PATCH /academico/inscripciones/{id}`: cambio de sección dentro del mismo
     * periodo, ajuste de estado (retiro registra `retirado_at`), número de lista
     * u observaciones.
     *
     * @param  array{seccion_id?: int, estado?: string, numero_lista?: int|null, observaciones?: string|null}  $datos
     */
    public function actualizar(Inscripcion $inscripcion, array $datos): Inscripcion
    {
        return DB::transaction(function () use ($inscripcion, $datos) {
            $periodo = PeriodoEscolar::query()->whereKey($inscripcion->periodo_escolar_id)->lockForUpdate()->firstOrFail();
            $inscripcion = Inscripcion::query()->whereKey($inscripcion->id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('academico.inscripcion_periodo_cerrado');
            }

            if (isset($datos['seccion_id']) && (int) $datos['seccion_id'] !== $inscripcion->seccion_id) {
                $destino = Seccion::query()->whereKey($datos['seccion_id'])->lockForUpdate()->firstOrFail();

                if ($destino->periodo_escolar_id !== $inscripcion->periodo_escolar_id) {
                    $this->fallar('academico.inscripcion_cambio_otro_periodo');
                }
                if (! $destino->activa) {
                    $this->fallar('academico.inscripcion_seccion_inactiva');
                }
            }

            if (isset($datos['estado'])) {
                $nuevoEstado = EstadoInscripcion::from($datos['estado']);
                if ($nuevoEstado === EstadoInscripcion::Retirada && $inscripcion->retirado_at === null) {
                    $datos['retirado_at'] = now();
                } elseif ($nuevoEstado !== EstadoInscripcion::Retirada && $inscripcion->retirado_at !== null) {
                    $datos['retirado_at'] = null;
                }
            }

            if ($datos !== []) {
                $inscripcion->fill($datos)->save();
            }

            return $inscripcion;
        });
    }

    /**
     * `DELETE /academico/inscripciones/{id}`: borra una inscripción errónea
     * (422 si el periodo está cerrado o ya tiene materias pendientes).
     */
    public function eliminar(Inscripcion $inscripcion): void
    {
        DB::transaction(function () use ($inscripcion) {
            $periodo = PeriodoEscolar::query()->whereKey($inscripcion->periodo_escolar_id)->lockForUpdate()->firstOrFail();
            $inscripcion = Inscripcion::query()->whereKey($inscripcion->id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('academico.inscripcion_periodo_cerrado');
            }

            if (
                $inscripcion->materiasPendientes()->exists()
                || $inscripcion->notasLapso()->exists()
                || $inscripcion->revisionesFinales()->exists()
                || $inscripcion->calificacionFinalPrimaria()->exists()
            ) {
                $this->fallar('academico.inscripcion_con_dependencias_no_eliminable');
            }

            $inscripcion->delete();
        });
    }

    private function mensajeBloque(int $creadas, int $fallidas): string
    {
        if ($creadas === 0) {
            return $fallidas === 1
                ? __('academico.inscripcion_bloque.ninguna_una')
                : __('academico.inscripcion_bloque.ninguna', ['fallidas' => $fallidas]);
        }

        $etiqueta = trans_choice('academico.inscripcion_bloque.estudiantes', $creadas, ['count' => $creadas]);

        if ($fallidas === 0) {
            return trans_choice('academico.inscripcion_bloque.creadas', $creadas, ['estudiantes' => $etiqueta]);
        }

        return trans_choice('academico.inscripcion_bloque.parcial', $fallidas, [
            'creadas' => $etiqueta,
            'fallidas' => $fallidas,
        ]);
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
