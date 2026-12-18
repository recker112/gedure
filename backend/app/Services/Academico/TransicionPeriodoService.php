<?php

namespace App\Services\Academico;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoMateriaPendiente;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Academico\NivelEducativo;
use App\Enums\Usuarios\EstadoEstudiante;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Models\User;
use App\Services\Notas\CalculadorDefinitiva;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Transición de periodo escolar: previsualización y ejecución idempotente
 * (docs/fases/fase-2-academico.md §4.1 y §5.2).
 *
 * Promueve al grado siguiente (`orden + 1` del mismo plan), egresa 6.º año
 * (`es_egreso = true`, marcando `Estudiante.estado = egresado`), marca
 * `elegir_plan` al pasar de 6.º grado de Primaria a 1.er año de una mención,
 * y registra materias pendientes (solo Media Técnica, con aviso si > 2).
 */
class TransicionPeriodoService
{
    /**
     * `GET /academico/periodos/{id}/transicion?periodo_destino_id=...`:
     * calcula sugerencias por sección y estudiante sin modificar datos.
     *
     * @return array<string, mixed>
     */
    public function previsualizar(PeriodoEscolar $origen, PeriodoEscolar $destino): array
    {
        $this->validarPeriodos($origen, $destino);

        $seccionesDestino = Seccion::query()
            ->select('secciones.*')
            ->join('grados', 'grados.id', '=', 'secciones.grado_id')
            ->where('secciones.periodo_escolar_id', $destino->id)
            ->where('secciones.activa', true)
            ->with(['grado.planEstudio'])
            ->orderBy('grados.plan_estudio_id')
            ->orderBy('grados.orden')
            ->orderBy('secciones.letra')
            ->get();

        $seccionesDestinoPorGrado = $seccionesDestino->groupBy('grado_id');

        $gradosPorPlan = Grado::query()
            ->orderBy('plan_estudio_id')
            ->orderBy('orden')
            ->get()
            ->groupBy('plan_estudio_id');

        $yaInscritosDestino = Inscripcion::query()
            ->where('periodo_escolar_id', $destino->id)
            ->pluck('estudiante_id')
            ->map(fn ($id) => (int) $id)
            ->flip();

        $seccionesOrigen = Seccion::query()
            ->select('secciones.*')
            ->join('grados', 'grados.id', '=', 'secciones.grado_id')
            ->where('secciones.periodo_escolar_id', $origen->id)
            ->whereHas('inscripciones', fn ($q) => $q->where('estado', EstadoInscripcion::Activa))
            ->with([
                'grado.planEstudio',
                'grado.pensum.materia',
                'inscripciones' => fn ($q) => $q
                    ->select('inscripciones.*')
                    ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
                    ->where('inscripciones.estado', EstadoInscripcion::Activa)
                    ->with('estudiante')
                    ->orderByRaw('inscripciones.numero_lista IS NULL')
                    ->orderBy('inscripciones.numero_lista')
                    ->orderBy('estudiantes.apellidos')
                    ->orderBy('estudiantes.nombres'),
            ])
            ->orderBy('grados.plan_estudio_id')
            ->orderBy('grados.orden')
            ->orderBy('secciones.letra')
            ->get();

        $lapsosOrigen = Lapso::query()
            ->where('periodo_escolar_id', $origen->id)
            ->orderBy('numero')
            ->get()
            ->keyBy('numero');

        $todasInscIds = $seccionesOrigen->flatMap(fn (Seccion $s) => $s->inscripciones->pluck('id'))->all();

        $notasPorInsc = $todasInscIds !== []
            ? NotaLapso::query()->whereIn('inscripcion_id', $todasInscIds)->get()->groupBy('inscripcion_id')
            : collect();

        $revisionesPorInsc = $todasInscIds !== []
            ? RevisionFinal::query()->whereIn('inscripcion_id', $todasInscIds)->get()->groupBy('inscripcion_id')
            : collect();

        $resumen = [
            'total_activas' => 0,
            'a_promover' => 0,
            'a_elegir_plan' => 0,
            'a_egresar' => 0,
        ];

        $seccionesData = $seccionesOrigen->map(function (Seccion $seccion) use (
            $gradosPorPlan,
            $seccionesDestinoPorGrado,
            $yaInscritosDestino,
            $lapsosOrigen,
            $notasPorInsc,
            $revisionesPorInsc,
            &$resumen,
        ) {
            $grado = $seccion->grado;
            $plan = $grado->planEstudio;
            $siguienteGrado = $this->siguienteGrado($grado, $gradosPorPlan->get($grado->plan_estudio_id, collect()));

            if ($grado->es_egreso) {
                $accion = 'egresada';
            } elseif ($siguienteGrado !== null) {
                $accion = 'promovida';
            } elseif ($plan->nivel === NivelEducativo::Primaria) {
                $accion = 'elegir_plan';
            } else {
                $accion = 'egresada';
            }

            $seccionDestinoSugerida = $siguienteGrado !== null
                ? $this->buscarSeccionSugerida($seccionesDestinoPorGrado->get($siguienteGrado->id, collect()), $seccion->letra)
                : null;

            $seccionRepitienteSugerida = $this->buscarSeccionSugerida(
                $seccionesDestinoPorGrado->get($grado->id, collect()),
                $seccion->letra,
            );

            $inscripciones = $seccion->inscripciones->map(function (Inscripcion $ins) use (
                $accion,
                $plan,
                $grado,
                $seccionDestinoSugerida,
                $seccionRepitienteSugerida,
                $yaInscritosDestino,
                $lapsosOrigen,
                $notasPorInsc,
                $revisionesPorInsc,
                &$resumen,
            ) {
                $resumen['total_activas']++;
                if ($accion === 'promovida') {
                    $resumen['a_promover']++;
                } elseif ($accion === 'elegir_plan') {
                    $resumen['a_elegir_plan']++;
                } else {
                    $resumen['a_egresar']++;
                }

                $materiasReprobadas = [];
                if ($plan->nivel === NivelEducativo::MediaTecnica) {
                    $notas = $notasPorInsc->get($ins->id) ?? collect();
                    $revs = $revisionesPorInsc->get($ins->id) ?? collect();

                    foreach ($grado->pensum as $pm) {
                        $mat = $pm->materia;
                        $notasMat = $notas->where('materia_id', $mat->id)->keyBy('lapso_id');
                        $l1 = $lapsosOrigen->has(1) ? $notasMat->get($lapsosOrigen->get(1)->id)?->nota_numerica : null;
                        $l2 = $lapsosOrigen->has(2) ? $notasMat->get($lapsosOrigen->get(2)->id)?->nota_numerica : null;
                        $l3 = $lapsosOrigen->has(3) ? $notasMat->get($lapsosOrigen->get(3)->id)?->nota_numerica : null;

                        $revsMat = $revs->where('materia_id', $mat->id)->keyBy('forma');
                        $calc = CalculadorDefinitiva::definitivaNumerica(
                            [$l1, $l2, $l3],
                            $revsMat->get(1)?->nota_numerica,
                            $revsMat->get(2)?->nota_numerica,
                        );

                        if ($calc['aprobada'] === false) {
                            $materiasReprobadas[] = [
                                'id' => $mat->id,
                                'codigo' => $mat->codigo,
                                'nombre' => $mat->nombre,
                                'definitiva' => $calc['definitiva'],
                            ];
                        }
                    }
                }

                return [
                    'inscripcion_id' => $ins->id,
                    'numero_lista' => $ins->numero_lista,
                    'estudiante' => [
                        'id' => $ins->estudiante->id,
                        'cedula' => $ins->estudiante->cedula,
                        'nombres' => $ins->estudiante->nombres,
                        'apellidos' => $ins->estudiante->apellidos,
                    ],
                    'accion_sugerida' => $accion,
                    'seccion_destino_sugerida_id' => $seccionDestinoSugerida?->id,
                    'seccion_repitiente_sugerida_id' => $seccionRepitienteSugerida?->id,
                    'ya_inscrito_destino' => $yaInscritosDestino->has($ins->estudiante_id),
                    'materias_reprobadas' => $materiasReprobadas,
                    'materias_pendientes_sugeridas' => array_column($materiasReprobadas, 'id'),
                ];
            })->values()->all();

            return [
                'seccion_id' => $seccion->id,
                'letra' => $seccion->letra,
                'codigo' => $seccion->codigo,
                'grado' => [
                    'id' => $grado->id,
                    'orden' => $grado->orden,
                    'nombre' => $grado->nombre,
                    'nombre_corto' => $grado->nombre_corto,
                    'es_egreso' => (bool) $grado->es_egreso,
                ],
                'plan' => [
                    'id' => $plan->id,
                    'nombre' => $plan->nombre,
                    'nivel' => $plan->nivel->value,
                ],
                'grado_destino_sugerido' => $siguienteGrado !== null ? [
                    'id' => $siguienteGrado->id,
                    'nombre' => $siguienteGrado->nombre,
                    'nombre_corto' => $siguienteGrado->nombre_corto,
                ] : null,
                'accion_sugerida' => $accion,
                'permite_materias_pendientes' => $plan->nivel === NivelEducativo::MediaTecnica,
                'pensum_origen' => $grado->pensum->map(fn ($p) => [
                    'id' => $p->materia->id,
                    'codigo' => $p->materia->codigo,
                    'nombre' => $p->materia->nombre,
                    'nombre_corto' => $p->materia->nombre_corto,
                ])->values()->all(),
                'inscripciones' => $inscripciones,
            ];
        })->values()->all();

        return [
            'periodo_origen' => [
                'id' => $origen->id,
                'nombre' => $origen->nombre,
                'estado' => $origen->estado->value,
            ],
            'periodo_destino' => [
                'id' => $destino->id,
                'nombre' => $destino->nombre,
                'estado' => $destino->estado->value,
            ],
            'resumen' => $resumen,
            'secciones_origen' => $seccionesData,
            'secciones_destino' => $seccionesDestino->map(fn (Seccion $s) => [
                'id' => $s->id,
                'grado_id' => $s->grado_id,
                'letra' => $s->letra,
                'codigo' => $s->codigo,
                'grado' => [
                    'id' => $s->grado->id,
                    'orden' => $s->grado->orden,
                    'nombre' => $s->grado->nombre,
                    'nombre_corto' => $s->grado->nombre_corto,
                ],
                'plan' => [
                    'id' => $s->grado->planEstudio->id,
                    'nombre' => $s->grado->planEstudio->nombre,
                    'nivel' => $s->grado->planEstudio->nivel->value,
                ],
            ])->values()->all(),
        ];
    }

    /**
     * `POST /academico/periodos/{id}/transicion`: ejecuta cada decisión en su
     * propia transacción de forma idempotente.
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

                // Idempotencia: si ya fue procesada antes, se omite sin duplicar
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

    /** @param Collection<int, Grado> $gradosDelPlan */
    private function siguienteGrado(Grado $actual, Collection $gradosDelPlan): ?Grado
    {
        return $gradosDelPlan->first(fn (Grado $g) => $g->orden > $actual->orden);
    }

    /** @param Collection<int, Seccion> $seccionesDelGrado */
    private function buscarSeccionSugerida(Collection $seccionesDelGrado, string $letra): ?Seccion
    {
        if ($seccionesDelGrado->isEmpty()) {
            return null;
        }

        return $seccionesDelGrado->first(fn (Seccion $s) => $s->letra === $letra)
            ?? $seccionesDelGrado->first();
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
