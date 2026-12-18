<?php

namespace App\Services\Notas;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Academico\NivelEducativo;
use App\Models\Academico\Asignacion;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Notas\EvaluacionParcial;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Policies\Notas\NotaPolicy;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * Consultas consolidadas del módulo de notas:
 * - Resumen para el Hub de carga (`GET /notas/panel`), acotado al profesor.
 * - Sábana digital por sección (`GET /notas/secciones/{seccionId}/sabana`).
 * - Consulta de calificaciones para el representante (`GET /mis-estudiantes/{id}/notas`).
 */
class SabanaService
{
    /**
     * `GET /notas/panel`: periodo, lapsos y tarjetas de secciones/materias
     * accesibles con progreso de carga (`cargadas / total_estudiantes`).
     *
     * @return array<string, mixed>
     */
    public function resumenPanel(User $actor, ?int $periodoId = null, ?int $lapsoId = null): array
    {
        $veTodas = NotaPolicy::veTodas($actor);

        $periodos = PeriodoEscolar::query()
            ->with(['lapsos' => fn ($q) => $q->orderBy('numero')])
            ->orderByDesc('fecha_inicio')
            ->orderByDesc('id')
            ->get();

        $periodo = ($periodoId !== null ? $periodos->firstWhere('id', $periodoId) : null)
            ?? $periodos->firstWhere('estado', EstadoPeriodo::Activo)
            ?? $periodos->first();

        if ($periodo === null) {
            return [
                'periodos' => [],
                'periodo' => null,
                'lapso_seleccionado' => null,
                'secciones' => [],
            ];
        }

        $lapso = ($lapsoId !== null ? $periodo->lapsos->firstWhere('id', $lapsoId) : null)
            ?? $periodo->lapsos->firstWhere('estado', EstadoLapso::Activo)
            ?? $periodo->lapsos->first();

        $seccionesQuery = Seccion::query()
            ->select('secciones.*')
            ->join('grados', 'grados.id', '=', 'secciones.grado_id')
            ->where('secciones.periodo_escolar_id', $periodo->id)
            ->when(! $veTodas, function (Builder $query) use ($actor) {
                $query->where(function (Builder $sub) use ($actor) {
                    $sub->where('secciones.docente_guia_id', $actor->id)
                        ->orWhereExists(function ($asig) use ($actor) {
                            $asig->selectRaw('1')
                                ->from('asignaciones')
                                ->whereColumn('asignaciones.seccion_id', 'secciones.id')
                                ->where('asignaciones.profesor_id', $actor->id);
                        });
                });
            })
            ->with([
                'grado.planEstudio',
                'grado.pensum.materia',
                'docenteGuia:id,name',
                'asignaciones.profesor:id,name',
            ])
            ->withCount([
                'inscripciones' => fn (Builder $q) => $q->where('estado', EstadoInscripcion::Activa),
            ])
            ->orderBy('grados.plan_estudio_id')
            ->orderBy('grados.orden')
            ->orderBy('secciones.letra');

        $secciones = $seccionesQuery->get();
        $seccionIds = $secciones->pluck('id')->all();

        // Conteo de notas cargadas por (seccion_id, materia_id) para el lapso seleccionado
        $cargadasMap = [];
        $cuadernosMap = [];

        if ($lapso !== null && $seccionIds !== []) {
            $conteos = NotaLapso::query()
                ->selectRaw('inscripciones.seccion_id, notas_lapso.materia_id, COUNT(*) as total')
                ->join('inscripciones', 'inscripciones.id', '=', 'notas_lapso.inscripcion_id')
                ->whereIn('inscripciones.seccion_id', $seccionIds)
                ->where('inscripciones.estado', EstadoInscripcion::Activa)
                ->where('notas_lapso.lapso_id', $lapso->id)
                ->groupBy('inscripciones.seccion_id', 'notas_lapso.materia_id')
                ->get();

            foreach ($conteos as $row) {
                $cargadasMap[$row->seccion_id.'|'.$row->materia_id] = (int) $row->total;
            }

            $cuadernos = EvaluacionParcial::query()
                ->select('seccion_id', 'materia_id')
                ->whereIn('seccion_id', $seccionIds)
                ->where('lapso_id', $lapso->id)
                ->distinct()
                ->get();

            foreach ($cuadernos as $c) {
                $cuadernosMap[$c->seccion_id.'|'.$c->materia_id] = true;
            }
        }

        $seccionesData = $secciones->map(function (Seccion $sec) use ($actor, $veTodas, $cargadasMap, $cuadernosMap) {
            $plan = $sec->grado->planEstudio;
            $esGuia = $sec->docente_guia_id === $actor->id;
            $asignacionesPorMat = $sec->asignaciones->keyBy('materia_id');

            $materias = $sec->grado->pensum
                ->sortBy('orden')
                ->filter(function ($pm) use ($veTodas, $esGuia, $plan, $asignacionesPorMat, $actor) {
                    if ($veTodas) {
                        return true;
                    }
                    if ($plan->nivel === NivelEducativo::Primaria && $esGuia) {
                        return true;
                    }

                    return $asignacionesPorMat->get($pm->materia_id)?->profesor_id === $actor->id;
                })
                ->map(function ($pm) use ($sec, $asignacionesPorMat, $cargadasMap, $cuadernosMap) {
                    $mat = $pm->materia;
                    $asig = $asignacionesPorMat->get($mat->id);
                    $key = $sec->id.'|'.$mat->id;

                    return [
                        'id' => $mat->id,
                        'codigo' => $mat->codigo,
                        'nombre' => $mat->nombre,
                        'nombre_corto' => $mat->nombre_corto,
                        'es_pasantia' => (bool) $mat->es_pasantia,
                        'profesor' => $asig?->profesor !== null ? [
                            'id' => $asig->profesor->id,
                            'name' => $asig->profesor->name,
                        ] : null,
                        'cargadas' => $cargadasMap[$key] ?? 0,
                        'total_estudiantes' => (int) ($sec->inscripciones_count ?? 0),
                        'tiene_cuaderno' => isset($cuadernosMap[$key]),
                    ];
                })
                ->values()
                ->all();

            return [
                'id' => $sec->id,
                'letra' => $sec->letra,
                'codigo' => $sec->codigo,
                'grado' => $sec->grado->nombre,
                'plan' => $plan->nombre,
                'nivel' => $plan->nivel->value,
                'escala' => $plan->escala->value,
                'es_docente_guia' => $esGuia,
                'inscripciones_count' => (int) ($sec->inscripciones_count ?? 0),
                'materias' => $materias,
            ];
        })->values()->all();

        return [
            'periodos' => $periodos->map(fn (PeriodoEscolar $p) => [
                'id' => $p->id,
                'nombre' => $p->nombre,
                'estado' => $p->estado->value,
            ])->values()->all(),
            'periodo' => [
                'id' => $periodo->id,
                'nombre' => $periodo->nombre,
                'estado' => $periodo->estado->value,
                'lapsos' => $periodo->lapsos->map(fn (Lapso $l) => [
                    'id' => $l->id,
                    'numero' => $l->numero,
                    'nombre' => $l->nombre,
                    'estado' => $l->estado->value,
                    'carga_abierta' => (bool) $l->carga_abierta,
                ])->values()->all(),
            ],
            'lapso_seleccionado' => $lapso !== null ? [
                'id' => $lapso->id,
                'numero' => $lapso->numero,
                'nombre' => $lapso->nombre,
                'estado' => $lapso->estado->value,
                'carga_abierta' => (bool) $lapso->carga_abierta,
            ] : null,
            'secciones' => $seccionesData,
        ];
    }

    /**
     * `GET /notas/secciones/{seccionId}/sabana`: matriz consolidada de la sección.
     *
     * @return array<string, mixed>
     */
    public function sabana(User $actor, Seccion $seccion): array
    {
        $seccion->loadMissing(['periodoEscolar', 'grado.planEstudio', 'grado.pensum.materia', 'docenteGuia:id,name']);

        $plan = $seccion->grado->planEstudio;
        $escala = $plan->escala;

        $lapsos = Lapso::query()
            ->where('periodo_escolar_id', $seccion->periodo_escolar_id)
            ->orderBy('numero')
            ->get()
            ->keyBy('numero');

        $materiasPensum = $seccion->grado->pensum->sortBy('orden')->values();

        // Acotar materias si es profesor sin visión global ni guía de esta sección
        if (! NotaPolicy::veTodas($actor) && $seccion->docente_guia_id !== $actor->id) {
            $misMateriasIds = Asignacion::query()
                ->where('seccion_id', $seccion->id)
                ->where('profesor_id', $actor->id)
                ->pluck('materia_id')
                ->flip();

            $materiasPensum = $materiasPensum->filter(fn ($pm) => $misMateriasIds->has($pm->materia_id))->values();
        }

        $inscripciones = Inscripcion::query()
            ->select('inscripciones.*')
            ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
            ->where('inscripciones.seccion_id', $seccion->id)
            ->where('inscripciones.estado', EstadoInscripcion::Activa)
            ->with([
                'estudiante',
                'materiasPendientes.materia',
                'calificacionFinalPrimaria',
            ])
            ->orderByRaw('inscripciones.numero_lista IS NULL')
            ->orderBy('inscripciones.numero_lista')
            ->orderBy('estudiantes.apellidos')
            ->orderBy('estudiantes.nombres')
            ->get();

        $inscIds = $inscripciones->pluck('id');
        $notasPorInsc = NotaLapso::query()->whereIn('inscripcion_id', $inscIds)->get()->groupBy('inscripcion_id');
        $revsPorInsc = $escala === EscalaEvaluacion::Numerica
            ? RevisionFinal::query()->whereIn('inscripcion_id', $inscIds)->get()->groupBy('inscripcion_id')
            : collect();

        $estudiantes = $inscripciones->map(function (Inscripcion $insc) use (
            $escala,
            $lapsos,
            $materiasPensum,
            $notasPorInsc,
            $revsPorInsc,
        ) {
            $notas = $notasPorInsc->get($insc->id) ?? collect();
            $revs = $revsPorInsc->get($insc->id) ?? collect();

            $celdas = [];
            $aprobadas = 0;
            $reprobadas = 0;
            $sinCompletar = 0;
            $literalesAnuales = [];

            foreach ($materiasPensum as $pm) {
                $mat = $pm->materia;
                $notasMat = $notas->where('materia_id', $mat->id)->keyBy('lapso_id');

                if ($escala === EscalaEvaluacion::Numerica) {
                    $l1 = $lapsos->has(1) ? $notasMat->get($lapsos->get(1)->id)?->nota_numerica : null;
                    $l2 = $lapsos->has(2) ? $notasMat->get($lapsos->get(2)->id)?->nota_numerica : null;
                    $l3 = $lapsos->has(3) ? $notasMat->get($lapsos->get(3)->id)?->nota_numerica : null;

                    $revsMat = $revs->where('materia_id', $mat->id)->keyBy('forma');
                    $r1 = $revsMat->get(1)?->nota_numerica;
                    $r2 = $revsMat->get(2)?->nota_numerica;

                    $calc = CalculadorDefinitiva::definitivaNumerica([$l1, $l2, $l3], $r1, $r2);

                    if ($calc['aprobada'] === true) {
                        $aprobadas++;
                    } elseif ($calc['aprobada'] === false) {
                        $reprobadas++;
                    } else {
                        $sinCompletar++;
                    }

                    $celdas[$mat->id] = [
                        'lapsos' => [1 => $l1, 2 => $l2, 3 => $l3],
                        'promedio_raw' => $calc['promedio_raw'],
                        'promedio_final' => $calc['promedio_final'],
                        'revision_1' => $r1,
                        'revision_2' => $r2,
                        'definitiva' => $calc['definitiva'],
                        'aprobada' => $calc['aprobada'],
                        'con_revision' => $calc['con_revision'],
                    ];
                } else {
                    $l1 = $lapsos->has(1) ? $notasMat->get($lapsos->get(1)->id)?->nota_literal : null;
                    $l2 = $lapsos->has(2) ? $notasMat->get($lapsos->get(2)->id)?->nota_literal : null;
                    $l3 = $lapsos->has(3) ? $notasMat->get($lapsos->get(3)->id)?->nota_literal : null;

                    foreach ([$l1, $l2, $l3] as $lit) {
                        if ($lit !== null) {
                            $literalesAnuales[] = $lit;
                        }
                    }

                    $celdas[$mat->id] = [
                        'lapsos' => [1 => $l1?->value, 2 => $l2?->value, 3 => $l3?->value],
                    ];
                }
            }

            $finalPrimaria = $insc->calificacionFinalPrimaria;

            return [
                'inscripcion_id' => $insc->id,
                'numero_lista' => $insc->numero_lista,
                'estudiante' => [
                    'id' => $insc->estudiante->id,
                    'cedula' => $insc->estudiante->cedula,
                    'nacionalidad' => $insc->estudiante->nacionalidad->value,
                    'nombres' => $insc->estudiante->nombres,
                    'apellidos' => $insc->estudiante->apellidos,
                ],
                'materias' => $celdas,
                'resumen' => $escala === EscalaEvaluacion::Numerica ? [
                    'aprobadas' => $aprobadas,
                    'reprobadas' => $reprobadas,
                    'sin_completar' => $sinCompletar,
                    'materias_pendientes' => $insc->materiasPendientes->map(fn ($mp) => [
                        'id' => $mp->id,
                        'estado' => $mp->estado->value,
                        'materia' => $mp->materia?->nombre_corto ?? $mp->materia?->nombre,
                    ])->values()->all(),
                ] : [
                    'literal_sugerido' => CalculadorDefinitiva::literalSugerido($literalesAnuales)?->value,
                    'final_primaria' => $finalPrimaria !== null ? [
                        'nota_literal' => $finalPrimaria->nota_literal->value,
                        'apreciacion_final' => $finalPrimaria->apreciacion_final,
                    ] : null,
                ],
            ];
        })->values()->all();

        return [
            'seccion' => [
                'id' => $seccion->id,
                'letra' => $seccion->letra,
                'codigo' => $seccion->codigo,
                'grado' => $seccion->grado->nombre,
                'plan' => $plan->nombre,
                'nivel' => $plan->nivel->value,
                'escala' => $escala->value,
                'docente_guia' => $seccion->docenteGuia !== null ? [
                    'id' => $seccion->docenteGuia->id,
                    'name' => $seccion->docenteGuia->name,
                ] : null,
            ],
            'periodo_escolar' => [
                'id' => $seccion->periodoEscolar->id,
                'nombre' => $seccion->periodoEscolar->nombre,
                'estado' => $seccion->periodoEscolar->estado->value,
            ],
            'lapsos' => $lapsos->values()->map(fn (Lapso $l) => [
                'id' => $l->id,
                'numero' => $l->numero,
                'nombre' => $l->nombre,
                'estado' => $l->estado->value,
                'carga_abierta' => (bool) $l->carga_abierta,
            ])->all(),
            'materias' => $materiasPensum->map(fn ($pm) => [
                'id' => $pm->materia->id,
                'codigo' => $pm->materia->codigo,
                'nombre' => $pm->materia->nombre,
                'nombre_corto' => $pm->materia->nombre_corto,
                'es_pasantia' => (bool) $pm->materia->es_pasantia,
            ])->all(),
            'estudiantes' => $estudiantes,
        ];
    }

    /**
     * `GET /mis-estudiantes/{id}/notas`: vista consolidada de calificaciones
     * de un estudiante para su representante.
     *
     * @return array<string, mixed>
     */
    public function notasEstudiante(Estudiante $estudiante, ?int $periodoId = null): array
    {
        /** @var Collection<int, Inscripcion> $inscripciones */
        $inscripciones = Inscripcion::query()
            ->where('estudiante_id', $estudiante->id)
            ->with([
                'periodoEscolar.lapsos' => fn ($q) => $q->orderBy('numero'),
                'seccion.grado.planEstudio',
                'seccion.grado.pensum.materia',
                'materiasPendientes.materia',
                'materiasPendientes.gradoOrigen',
                'materiasPendientes.evaluaciones',
                'calificacionFinalPrimaria',
            ])
            ->orderByDesc('periodo_escolar_id')
            ->get();

        $periodosDisponibles = $inscripciones->map(fn (Inscripcion $i) => [
            'id' => $i->periodoEscolar->id,
            'nombre' => $i->periodoEscolar->nombre,
            'estado' => $i->periodoEscolar->estado->value,
        ])->values()->all();

        $inscripcion = ($periodoId !== null ? $inscripciones->firstWhere('periodo_escolar_id', $periodoId) : null)
            ?? $inscripciones->first(fn (Inscripcion $i) => $i->periodoEscolar->estado === EstadoPeriodo::Activo)
            ?? $inscripciones->first();

        if ($inscripcion === null) {
            return [
                'periodos' => [],
                'inscripcion' => null,
                'materias' => [],
                'materias_pendientes' => [],
                'final_primaria' => null,
            ];
        }

        $plan = $inscripcion->seccion->grado->planEstudio;
        $escala = $plan->escala;
        $lapsos = $inscripcion->periodoEscolar->lapsos->keyBy('numero');

        $notas = NotaLapso::query()->where('inscripcion_id', $inscripcion->id)->get();
        $revs = $escala === EscalaEvaluacion::Numerica
            ? RevisionFinal::query()->where('inscripcion_id', $inscripcion->id)->get()
            : collect();

        $materias = $inscripcion->seccion->grado->pensum
            ->sortBy('orden')
            ->map(function ($pm) use ($escala, $lapsos, $notas, $revs) {
                $mat = $pm->materia;
                $notasMat = $notas->where('materia_id', $mat->id)->keyBy('lapso_id');

                if ($escala === EscalaEvaluacion::Numerica) {
                    $l1 = $lapsos->has(1) ? $notasMat->get($lapsos->get(1)->id)?->nota_numerica : null;
                    $l2 = $lapsos->has(2) ? $notasMat->get($lapsos->get(2)->id)?->nota_numerica : null;
                    $l3 = $lapsos->has(3) ? $notasMat->get($lapsos->get(3)->id)?->nota_numerica : null;

                    $revsMat = $revs->where('materia_id', $mat->id)->keyBy('forma');
                    $r1 = $revsMat->get(1)?->nota_numerica;
                    $r2 = $revsMat->get(2)?->nota_numerica;

                    $calc = CalculadorDefinitiva::definitivaNumerica([$l1, $l2, $l3], $r1, $r2);

                    return [
                        'id' => $mat->id,
                        'codigo' => $mat->codigo,
                        'nombre' => $mat->nombre,
                        'nombre_corto' => $mat->nombre_corto,
                        'es_pasantia' => (bool) $mat->es_pasantia,
                        'lapsos' => [1 => $l1, 2 => $l2, 3 => $l3],
                        'promedio_final' => $calc['promedio_final'],
                        'revision_1' => $r1,
                        'revision_2' => $r2,
                        'definitiva' => $calc['definitiva'],
                        'aprobada' => $calc['aprobada'],
                    ];
                }

                $lapsosLit = [];
                foreach ([1, 2, 3] as $num) {
                    $notaObj = $lapsos->has($num) ? $notasMat->get($lapsos->get($num)->id) : null;
                    $lapsosLit[$num] = $notaObj !== null ? [
                        'nota_literal' => $notaObj->nota_literal?->value,
                        'descripcion' => $notaObj->descripcion,
                    ] : null;
                }

                return [
                    'id' => $mat->id,
                    'codigo' => $mat->codigo,
                    'nombre' => $mat->nombre,
                    'nombre_corto' => $mat->nombre_corto,
                    'lapsos' => $lapsosLit,
                ];
            })
            ->values()
            ->all();

        $pendientes = $inscripcion->materiasPendientes->map(fn ($mp) => [
            'id' => $mp->id,
            'estado' => $mp->estado->value,
            'materia' => $mp->materia->nombre,
            'grado_origen' => $mp->gradoOrigen?->nombre,
            'evaluaciones' => $mp->evaluaciones->map(fn ($e) => [
                'momento' => $e->momento,
                'nota_numerica' => $e->nota_numerica,
                'fecha' => $e->fecha?->toDateString(),
            ])->values()->all(),
        ])->values()->all();

        $finalPrimaria = $inscripcion->calificacionFinalPrimaria;

        return [
            'periodos' => $periodosDisponibles,
            'inscripcion' => [
                'id' => $inscripcion->id,
                'periodo_escolar_id' => $inscripcion->periodo_escolar_id,
                'periodo_nombre' => $inscripcion->periodoEscolar->nombre,
                'grado' => $inscripcion->seccion->grado->nombre,
                'letra' => $inscripcion->seccion->letra,
                'plan' => $plan->nombre,
                'nivel' => $plan->nivel->value,
                'escala' => $escala->value,
                'estado' => $inscripcion->estado->value,
            ],
            'materias' => $materias,
            'materias_pendientes' => $pendientes,
            'final_primaria' => $finalPrimaria !== null ? [
                'nota_literal' => $finalPrimaria->nota_literal->value,
                'apreciacion_final' => $finalPrimaria->apreciacion_final,
                'confirmada_at' => $finalPrimaria->confirmada_at?->toJSON(),
            ] : null,
        ];
    }
}
