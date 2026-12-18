<?php

namespace App\Services\Academico;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoMateriaPendiente;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Academico\NivelEducativo;
use App\Enums\Usuarios\EstadoEstudiante;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Transición de periodo escolar: coordinación de previsualización y ejecución
 * idempotente por estudiante (docs/fases/fase-2-academico.md §4.1 y §5.2).
 */
class TransicionPeriodoService
{
    public function __construct(private readonly TransicionPreviewService $preview) {}

    /**
     * `GET /academico/periodos/{id}/transicion?periodo_destino_id=...`:
     * calcula sugerencias por sección y estudiante sin modificar datos.
     *
     * @return array<string, mixed>
     */
    public function previsualizar(PeriodoEscolar $origen, PeriodoEscolar $destino): array
    {
        $this->validarPeriodos($origen, $destino);

        return $this->preview->generar($origen, $destino);
    }

    /**
     * `POST /academico/periodos/{id}/transicion`: ejecuta cada decisión en su
     * propia transacción de forma idempotente (exige los 3 lapsos cerrados).
     *
     * @param  list<array{inscripcion_id: int, resultado: string, seccion_destino_id?: int|null, materias_pendientes?: list<int>}>  $decisiones
     * @return array{processed: list<array<string, mixed>>, skipped: list<array<string, mixed>>, failed: list<array<string, mixed>>, advertencias: list<string>, msg: string}
     */
    public function ejecutar(PeriodoEscolar $origen, PeriodoEscolar $destino, array $decisiones, User $actor): array
    {
        $this->validarPeriodos($origen, $destino);

        $lapsosOrigen = Lapso::query()
            ->where('periodo_escolar_id', $origen->id)
            ->get(['estado']);

        if (
            $lapsosOrigen->count() < 3
            || $lapsosOrigen->contains(fn (Lapso $l) => $l->estado !== EstadoLapso::Cerrado)
        ) {
            $this->fallar('academico.transicion_requiere_lapsos_cerrados');
        }

        $fecha = now(config('app.school_timezone'))->toDateString();
        $processed = [];
        $skipped = [];
        $failed = [];
        $advertencias = [];

        foreach ($decisiones as $decision) {
            $inscripcionId = (int) $decision['inscripcion_id'];
            $resultado = EstadoInscripcion::from($decision['resultado']);
            $seccionDestinoId = isset($decision['seccion_destino_id']) ? (int) $decision['seccion_destino_id'] : null;
            $pendientesIds = array_values(array_unique(array_map('intval', $decision['materias_pendientes'] ?? [])));

            $res = DB::transaction(function () use (
                $origen,
                $destino,
                $inscripcionId,
                $resultado,
                $seccionDestinoId,
                $pendientesIds,
                $fecha,
                $actor,
            ) {
                $inscripcion = Inscripcion::query()
                    ->with(['estudiante', 'seccion.grado.planEstudio'])
                    ->whereKey($inscripcionId)
                    ->lockForUpdate()
                    ->first();

                if ($inscripcion === null) {
                    return ['failed' => ['inscripcion_id' => $inscripcionId, 'status' => 404, 'msg' => __('academico.inscripcion_no_encontrada')]];
                }

                if ($inscripcion->periodo_escolar_id !== $origen->id) {
                    return ['failed' => ['inscripcion_id' => $inscripcionId, 'status' => 422, 'msg' => __('academico.transicion_inscripcion_otro_periodo')]];
                }

                if ($inscripcion->estado !== EstadoInscripcion::Activa) {
                    return ['skipped' => [
                        'inscripcion_id' => $inscripcion->id,
                        'estudiante_id' => $inscripcion->estudiante_id,
                        'estado' => $inscripcion->estado->value,
                        'msg' => __('academico.transicion_ya_procesada'),
                    ]];
                }

                $requiereDestino = in_array($resultado, [EstadoInscripcion::Promovida, EstadoInscripcion::Repitiente], true);

                if (! $requiereDestino && $pendientesIds !== []) {
                    return ['failed' => ['inscripcion_id' => $inscripcionId, 'status' => 422, 'msg' => __('academico.transicion_pendientes_sin_destino')]];
                }

                $nuevaInscripcionId = null;
                $advertencia = null;

                if ($requiereDestino) {
                    if ($seccionDestinoId === null) {
                        return ['failed' => ['inscripcion_id' => $inscripcionId, 'status' => 422, 'msg' => __('academico.transicion_seccion_destino_requerida')]];
                    }

                    $seccionDestino = Seccion::query()->whereKey($seccionDestinoId)->lockForUpdate()->first();
                    if ($seccionDestino === null || $seccionDestino->periodo_escolar_id !== $destino->id || ! $seccionDestino->activa) {
                        return ['failed' => ['inscripcion_id' => $inscripcionId, 'status' => 422, 'msg' => __('academico.transicion_seccion_destino_invalida')]];
                    }

                    $yaEnDestino = Inscripcion::query()
                        ->where('estudiante_id', $inscripcion->estudiante_id)
                        ->where('periodo_escolar_id', $destino->id)
                        ->exists();

                    if ($yaEnDestino) {
                        return ['failed' => ['inscripcion_id' => $inscripcionId, 'status' => 422, 'msg' => __('academico.inscripcion_ya_inscrito_periodo')]];
                    }

                    $gradoOrigen = $inscripcion->seccion->grado;
                    if ($pendientesIds !== [] && $gradoOrigen->planEstudio->nivel !== NivelEducativo::MediaTecnica) {
                        return ['failed' => ['inscripcion_id' => $inscripcionId, 'status' => 422, 'msg' => __('academico.materia_pendiente_solo_media_tecnica')]];
                    }

                    $siguienteLista = ((int) Inscripcion::query()
                        ->where('seccion_id', $seccionDestino->id)
                        ->where('estado', EstadoInscripcion::Activa)
                        ->max('numero_lista')) + 1;

                    $nueva = Inscripcion::create([
                        'periodo_escolar_id' => $destino->id,
                        'seccion_id' => $seccionDestino->id,
                        'estudiante_id' => $inscripcion->estudiante_id,
                        'numero_lista' => $siguienteLista,
                        'estado' => EstadoInscripcion::Activa,
                        'fecha_inscripcion' => $fecha,
                        'inscrito_por' => $actor->id,
                    ]);

                    $nuevaInscripcionId = $nueva->id;

                    foreach ($pendientesIds as $materiaId) {
                        $nueva->materiasPendientes()->create([
                            'estudiante_id' => $inscripcion->estudiante_id,
                            'materia_id' => $materiaId,
                            'grado_origen_id' => $gradoOrigen->id,
                            'estado' => EstadoMateriaPendiente::Pendiente,
                        ]);
                    }

                    if (count($pendientesIds) > MateriaPendienteService::TOPE_ORIENTATIVO) {
                        $advertencia = __('academico.transicion_aviso_tope_estudiante', [
                            'estudiante' => $inscripcion->estudiante->nombreCompleto(),
                            'tope' => MateriaPendienteService::TOPE_ORIENTATIVO,
                            'total' => count($pendientesIds),
                        ]);
                    }

                    $inscripcion->forceFill(['estado' => $resultado])->save();
                } elseif ($resultado === EstadoInscripcion::Egresada) {
                    $inscripcion->forceFill(['estado' => EstadoInscripcion::Egresada])->save();
                    $inscripcion->estudiante->forceFill(['estado' => EstadoEstudiante::Egresado])->save();
                } else {
                    $inscripcion->forceFill([
                        'estado' => EstadoInscripcion::Retirada,
                        'retirado_at' => now(),
                    ])->save();
                }

                return [
                    'processed' => [
                        'inscripcion_origen_id' => $inscripcion->id,
                        'inscripcion_destino_id' => $nuevaInscripcionId,
                        'estudiante_id' => $inscripcion->estudiante_id,
                        'resultado' => $resultado->value,
                        'materias_pendientes_creadas' => count($pendientesIds),
                    ],
                    'advertencia' => $advertencia,
                ];
            });

            if (isset($res['failed'])) {
                $failed[] = $res['failed'];
            } elseif (isset($res['skipped'])) {
                $skipped[] = $res['skipped'];
            } else {
                $processed[] = $res['processed'];
                if ($res['advertencia'] !== null) {
                    $advertencias[] = $res['advertencia'];
                }
            }
        }

        return [
            'processed' => $processed,
            'skipped' => $skipped,
            'failed' => $failed,
            'advertencias' => $advertencias,
            'msg' => $this->mensajeResumen(count($processed), count($skipped), count($failed)),
        ];
    }

    private function validarPeriodos(PeriodoEscolar $origen, PeriodoEscolar $destino): void
    {
        if ($origen->id === $destino->id) {
            $this->fallar('academico.transicion_mismo_periodo');
        }

        if ($destino->estado === EstadoPeriodo::Cerrado) {
            $this->fallar('academico.transicion_destino_cerrado');
        }
    }

    private function mensajeResumen(int $procesadas, int $omitidas, int $fallidas): string
    {
        if ($procesadas > 0 && $fallidas === 0) {
            return trans_choice('academico.transicion_resumen.procesadas', $procesadas, ['count' => $procesadas]);
        }

        if ($procesadas > 0) {
            return __('academico.transicion_resumen.parcial', [
                'procesadas' => $procesadas,
                'fallidas' => $fallidas,
            ]);
        }

        if ($omitidas > 0 && $fallidas === 0) {
            return __('academico.transicion_resumen.omitidas', ['omitidas' => $omitidas]);
        }

        return __('academico.transicion_resumen.ninguna');
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
