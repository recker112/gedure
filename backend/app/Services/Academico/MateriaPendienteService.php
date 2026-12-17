<?php

namespace App\Services\Academico;

use App\Enums\Academico\EstadoMateriaPendiente;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Academico\NivelEducativo;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\MateriaPendiente;
use App\Models\Academico\PeriodoEscolar;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Materias pendientes arrastradas en Media Técnica
 * (docs/fases/fase-2-academico.md §2.10, §4.3 y decisión 2).
 *
 * Solo aplican cuando el grado de origen pertenece a `media_tecnica` (422 en
 * Primaria). El tope de 2 es orientativo: si se supera, registra la pendiente y
 * devuelve una advertencia para la UI sin bloqueo duro.
 */
class MateriaPendienteService
{
    /** Tope orientativo de materias pendientes por inscripción (decisión 2). */
    public const TOPE_ORIENTATIVO = 2;

    /**
     * `POST /academico/inscripciones/{id}/materias-pendientes`.
     *
     * @param  array{materia_id: int, grado_origen_id: int, observaciones?: string|null}  $datos
     * @return array{materia_pendiente: MateriaPendiente, advertencias: list<string>}
     */
    public function crear(Inscripcion $inscripcion, array $datos): array
    {
        return DB::transaction(function () use ($inscripcion, $datos) {
            $periodo = PeriodoEscolar::query()->whereKey($inscripcion->periodo_escolar_id)->lockForUpdate()->firstOrFail();
            $inscripcion = Inscripcion::query()->whereKey($inscripcion->id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('academico.inscripcion_periodo_cerrado');
            }

            $gradoOrigen = Grado::query()->with('planEstudio')->findOrFail($datos['grado_origen_id']);

            if ($gradoOrigen->planEstudio->nivel !== NivelEducativo::MediaTecnica) {
                $this->fallar('academico.materia_pendiente_solo_media_tecnica');
            }

            $duplicada = $inscripcion->materiasPendientes()
                ->where('materia_id', $datos['materia_id'])
                ->exists();

            if ($duplicada) {
                $this->fallar('academico.materia_pendiente_duplicada');
            }

            $pendiente = $inscripcion->materiasPendientes()->create([
                'estudiante_id' => $inscripcion->estudiante_id,
                'materia_id' => $datos['materia_id'],
                'grado_origen_id' => $gradoOrigen->id,
                'estado' => EstadoMateriaPendiente::Pendiente,
                'observaciones' => $datos['observaciones'] ?? null,
            ]);

            $total = $inscripcion->materiasPendientes()->count();
            $advertencias = [];
            if ($total > self::TOPE_ORIENTATIVO) {
                $advertencias[] = __('academico.materia_pendiente_aviso_tope', [
                    'tope' => self::TOPE_ORIENTATIVO,
                    'total' => $total,
                ]);
            }

            return [
                'materia_pendiente' => $pendiente,
                'advertencias' => $advertencias,
            ];
        });
    }

    /**
     * `PATCH /academico/materias-pendientes/{id}`: resuelve (`aprobada`/`reprobada`)
     * o edita observaciones.
     *
     * @param  array{estado?: string, observaciones?: string|null}  $datos
     */
    public function actualizar(MateriaPendiente $pendiente, array $datos): MateriaPendiente
    {
        return DB::transaction(function () use ($pendiente, $datos) {
            $pendiente = MateriaPendiente::query()->with('inscripcion')->whereKey($pendiente->id)->lockForUpdate()->firstOrFail();
            $periodo = PeriodoEscolar::query()->whereKey($pendiente->inscripcion->periodo_escolar_id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('academico.inscripcion_periodo_cerrado');
            }

            if (isset($datos['estado'])) {
                $nuevoEstado = EstadoMateriaPendiente::from($datos['estado']);
                if ($nuevoEstado === EstadoMateriaPendiente::Pendiente) {
                    $datos['resuelta_at'] = null;
                } elseif ($pendiente->resuelta_at === null) {
                    $datos['resuelta_at'] = now();
                }
            }

            if ($datos !== []) {
                $pendiente->fill($datos)->save();
            }

            return $pendiente;
        });
    }

    /** `DELETE /academico/materias-pendientes/{id}`. */
    public function eliminar(MateriaPendiente $pendiente): void
    {
        DB::transaction(function () use ($pendiente) {
            $pendiente = MateriaPendiente::query()->with('inscripcion')->whereKey($pendiente->id)->lockForUpdate()->firstOrFail();
            $periodo = PeriodoEscolar::query()->whereKey($pendiente->inscripcion->periodo_escolar_id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('academico.inscripcion_periodo_cerrado');
            }

            $pendiente->delete();
        });
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
