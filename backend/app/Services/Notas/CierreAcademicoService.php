<?php

namespace App\Services\Notas;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoMateriaPendiente;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Notas\AccionHistorialNota;
use App\Enums\Notas\NotaLiteral;
use App\Enums\Permission;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\MateriaPendiente;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Notas\CalificacionFinalPrimaria;
use App\Models\Notas\EvaluacionPendiente;
use App\Models\Notas\NotaHistorial;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Models\User;
use App\Policies\Notas\NotaPolicy;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Cierre académico anual: evaluaciones de revisión (1.ª y 2.ª forma) y momentos
 * de materias pendientes en Media Técnica, más calificación final anual de Primaria
 * (docs/fases/fase-3-notas.md §2.4–§2.6 y §4.3).
 */
class CierreAcademicoService
{
    /**
     * `GET /notas/secciones/{seccionId}/revisiones`: lista los estudiantes de
     * Media Técnica con materias reprobadas (`promedio < 10`), sus revisiones
     * registradas y las materias pendientes con sus momentos `1..4`.
     *
     * @return array<string, mixed>
     */
    public function listarRevisiones(Seccion $seccion): array
    {
        $seccion->loadMissing(['periodoEscolar', 'grado.planEstudio', 'grado.pensum.materia']);

        if ($seccion->grado->planEstudio->escala !== EscalaEvaluacion::Numerica) {
            $this->fallar('notas.revision_solo_numerica');
        }

        $lapsos = Lapso::query()
            ->where('periodo_escolar_id', $seccion->periodo_escolar_id)
            ->orderBy('numero')
            ->get()
            ->keyBy('numero');

        $inscripciones = Inscripcion::query()
            ->select('inscripciones.*')
            ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
            ->where('inscripciones.seccion_id', $seccion->id)
            ->where('inscripciones.estado', EstadoInscripcion::Activa)
            ->with([
                'estudiante',
                'materiasPendientes.materia',
                'materiasPendientes.gradoOrigen',
                'materiasPendientes.evaluaciones',
            ])
            ->orderByRaw('inscripciones.numero_lista IS NULL')
            ->orderBy('inscripciones.numero_lista')
            ->orderBy('estudiantes.apellidos')
            ->orderBy('estudiantes.nombres')
            ->get();

        $inscIds = $inscripciones->pluck('id');

        $notasPorInsc = NotaLapso::query()
            ->whereIn('inscripcion_id', $inscIds)
            ->get()
            ->groupBy('inscripcion_id');

        $revisionesPorInsc = RevisionFinal::query()
            ->whereIn('inscripcion_id', $inscIds)
            ->orderBy('forma')
            ->get()
            ->groupBy('inscripcion_id');

        $materiasPensum = $seccion->grado->pensum->sortBy('orden')->values();

        $estudiantes = [];

        foreach ($inscripciones as $insc) {
            $notas = $notasPorInsc->get($insc->id) ?? collect();
            $revisiones = $revisionesPorInsc->get($insc->id) ?? collect();

            $enRevision = [];

            foreach ($materiasPensum as $pm) {
                $materia = $pm->materia;
                $notasMateria = $notas->where('materia_id', $materia->id)->keyBy('lapso_id');
                $l1 = $lapsos->has(1) ? $notasMateria->get($lapsos->get(1)->id)?->nota_numerica : null;
                $l2 = $lapsos->has(2) ? $notasMateria->get($lapsos->get(2)->id)?->nota_numerica : null;
                $l3 = $lapsos->has(3) ? $notasMateria->get($lapsos->get(3)->id)?->nota_numerica : null;

                $revMat = $revisiones->where('materia_id', $materia->id)->keyBy('forma');
                /** @var RevisionFinal|null $f1 */
                $f1 = $revMat->get(1);
                /** @var RevisionFinal|null $f2 */
                $f2 = $revMat->get(2);

                $calc = CalculadorDefinitiva::definitivaNumerica([$l1, $l2, $l3], $f1?->nota_numerica, $f2?->nota_numerica);

                // Incluir si reprobó el promedio (< 10) o si ya tiene alguna revisión registrada
                $reproboPromedio = $calc['promedio_final'] !== null && $calc['promedio_final'] < CalculadorDefinitiva::NOTA_MINIMA_APROBATORIA;
                if (! $reproboPromedio && $f1 === null && $f2 === null) {
                    continue;
                }

                $enRevision[] = [
                    'materia' => [
                        'id' => $materia->id,
                        'codigo' => $materia->codigo,
                        'nombre' => $materia->nombre,
                        'nombre_corto' => $materia->nombre_corto,
                    ],
                    'lapsos' => [1 => $l1, 2 => $l2, 3 => $l3],
                    'promedio_final' => $calc['promedio_final'],
                    'forma_1' => $f1 !== null ? [
                        'id' => $f1->id,
                        'nota_numerica' => $f1->nota_numerica,
                        'fecha' => $f1->fecha?->toDateString(),
                        'observaciones' => $f1->observaciones,
                    ] : null,
                    'forma_2' => $f2 !== null ? [
                        'id' => $f2->id,
                        'nota_numerica' => $f2->nota_numerica,
                        'fecha' => $f2->fecha?->toDateString(),
                        'observaciones' => $f2->observaciones,
                    ] : null,
                    'definitiva' => $calc['definitiva'],
                    'aprobada' => $calc['aprobada'],
                ];
            }

            $pendientes = $insc->materiasPendientes->map(fn (MateriaPendiente $mp) => [
                'id' => $mp->id,
                'estado' => $mp->estado->value,
                'materia' => [
                    'id' => $mp->materia->id,
                    'codigo' => $mp->materia->codigo,
                    'nombre' => $mp->materia->nombre,
                    'nombre_corto' => $mp->materia->nombre_corto,
                ],
                'grado_origen' => $mp->gradoOrigen?->nombre,
                'evaluaciones' => $mp->evaluaciones->map(fn (EvaluacionPendiente $ev) => [
                    'id' => $ev->id,
                    'momento' => $ev->momento,
                    'nota_numerica' => $ev->nota_numerica,
                    'fecha' => $ev->fecha?->toDateString(),
                    'observaciones' => $ev->observaciones,
                ])->values()->all(),
            ])->values()->all();

            if ($enRevision === [] && $pendientes === []) {
                continue;
            }

            $estudiantes[] = [
                'inscripcion_id' => $insc->id,
                'numero_lista' => $insc->numero_lista,
                'estudiante' => [
                    'id' => $insc->estudiante->id,
                    'cedula' => $insc->estudiante->cedula,
                    'nacionalidad' => $insc->estudiante->nacionalidad->value,
                    'nombres' => $insc->estudiante->nombres,
                    'apellidos' => $insc->estudiante->apellidos,
                ],
                'materias_revision' => $enRevision,
                'materias_pendientes' => $pendientes,
            ];
        }

        return [
            'seccion_id' => $seccion->id,
            'periodo_cerrado' => $seccion->periodoEscolar->estado === EstadoPeriodo::Cerrado,
            'estudiantes' => $estudiantes,
        ];
    }

    /**
     * `PUT /notas/inscripciones/{inscripcionId}/materias/{materiaId}/revision`:
     * registra o actualiza la 1.ª o 2.ª forma de revisión en Media Técnica.
     *
     * @param  array{forma: int, nota_numerica: int, fecha?: string|null, observaciones?: string|null}  $datos
     */
    public function guardarRevision(
        User $actor,
        Inscripcion $inscripcion,
        Materia $materia,
        array $datos,
    ): RevisionFinal {
        return DB::transaction(function () use ($actor, $inscripcion, $materia, $datos) {
            $inscripcion = Inscripcion::query()
                ->with(['seccion.grado.planEstudio', 'periodoEscolar'])
                ->whereKey($inscripcion->id)
                ->lockForUpdate()
                ->firstOrFail();

            $periodo = PeriodoEscolar::query()->whereKey($inscripcion->periodo_escolar_id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('notas.periodo_cerrado');
            }

            if ($inscripcion->seccion->grado->planEstudio->escala !== EscalaEvaluacion::Numerica) {
                $this->fallar('notas.revision_solo_numerica');
            }

            $enPensum = PensumMateria::query()
                ->where('grado_id', $inscripcion->seccion->grado_id)
                ->where('materia_id', $materia->id)
                ->exists();

            if (! $enPensum) {
                $this->fallar('notas.materia_fuera_pensum');
            }

            // Verificar los 3 lapsos cargados y promedio reprobado (< 10)
            $notasLapsos = NotaLapso::query()
                ->where('inscripcion_id', $inscripcion->id)
                ->where('materia_id', $materia->id)
                ->pluck('nota_numerica')
                ->all();

            $calc = CalculadorDefinitiva::definitivaNumerica($notasLapsos);
            if (! $calc['completa']) {
                $this->fallar('notas.revision_requiere_3_lapsos');
            }
            if ($calc['promedio_final'] >= CalculadorDefinitiva::NOTA_MINIMA_APROBATORIA) {
                $this->fallar('notas.revision_materia_ya_aprobada');
            }

            $forma = (int) $datos['forma'];

            if ($forma === 2) {
                $forma1 = RevisionFinal::query()
                    ->where('inscripcion_id', $inscripcion->id)
                    ->where('materia_id', $materia->id)
                    ->where('forma', 1)
                    ->lockForUpdate()
                    ->first();

                if ($forma1 === null) {
                    $this->fallar('notas.revision_requiere_forma_1');
                }
                if ($forma1->nota_numerica >= CalculadorDefinitiva::NOTA_MINIMA_APROBATORIA) {
                    $this->fallar('notas.revision_forma_1_aprobada');
                }
            }

            $fecha = $datos['fecha'] ?? now(config('app.school_timezone'))->toDateString();
            $obs = isset($datos['observaciones']) ? trim((string) $datos['observaciones']) : '';
            $obs = $obs === '' ? null : $obs;

            $existente = RevisionFinal::query()
                ->where('inscripcion_id', $inscripcion->id)
                ->where('materia_id', $materia->id)
                ->where('forma', $forma)
                ->lockForUpdate()
                ->first();

            if ($existente !== null) {
                $anterior = $existente->snapshot();
                $existente->fill([
                    'nota_numerica' => (int) $datos['nota_numerica'],
                    'fecha' => $fecha,
                    'observaciones' => $obs,
                    'registrada_por' => $actor->id,
                ])->save();

                NotaHistorial::create([
                    'entidad_tipo' => NotaHistorial::TIPO_REVISION_FINAL,
                    'entidad_id' => $existente->id,
                    'inscripcion_id' => $inscripcion->id,
                    'materia_id' => $materia->id,
                    'lapso_id' => null,
                    'accion' => AccionHistorialNota::Actualizada,
                    'valor_anterior' => $anterior,
                    'valor_nuevo' => $existente->snapshot(),
                    'motivo' => null,
                    'actor_id' => $actor->id,
                ]);

                return $existente;
            }

            $revision = RevisionFinal::create([
                'inscripcion_id' => $inscripcion->id,
                'materia_id' => $materia->id,
                'forma' => $forma,
                'nota_numerica' => (int) $datos['nota_numerica'],
                'fecha' => $fecha,
                'observaciones' => $obs,
                'registrada_por' => $actor->id,
            ]);

            NotaHistorial::create([
                'entidad_tipo' => NotaHistorial::TIPO_REVISION_FINAL,
                'entidad_id' => $revision->id,
                'inscripcion_id' => $inscripcion->id,
                'materia_id' => $materia->id,
                'lapso_id' => null,
                'accion' => AccionHistorialNota::Creada,
                'valor_anterior' => null,
                'valor_nuevo' => $revision->snapshot(),
                'motivo' => null,
                'actor_id' => $actor->id,
            ]);

            return $revision;
        });
    }

    /**
     * `POST /notas/materias-pendientes/{id}/evaluaciones`:
     * registra un momento (`1..4`) de una materia pendiente y actualiza su estado
     * automáticamente si aprueba (`≥ 10`) o reprueba el 4.º momento (`< 10`).
     *
     * @param  array{momento: int, nota_numerica: int, fecha?: string|null, observaciones?: string|null}  $datos
     * @return array{evaluacion: EvaluacionPendiente, materia_pendiente: MateriaPendiente}
     */
    public function registrarEvaluacionPendiente(
        User $actor,
        MateriaPendiente $pendiente,
        array $datos,
    ): array {
        return DB::transaction(function () use ($actor, $pendiente, $datos) {
            $pendiente = MateriaPendiente::query()
                ->with(['inscripcion.periodoEscolar'])
                ->whereKey($pendiente->id)
                ->lockForUpdate()
                ->firstOrFail();

            $periodo = PeriodoEscolar::query()->whereKey($pendiente->inscripcion->periodo_escolar_id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('notas.periodo_cerrado');
            }

            if ($pendiente->estado === EstadoMateriaPendiente::Aprobada) {
                $this->fallar('notas.pendiente_ya_aprobada');
            }

            $momento = (int) $datos['momento'];
            $yaExiste = EvaluacionPendiente::query()
                ->where('materia_pendiente_id', $pendiente->id)
                ->where('momento', $momento)
                ->exists();

            if ($yaExiste) {
                $this->fallar('notas.pendiente_momento_duplicado');
            }

            $nota = (int) $datos['nota_numerica'];
            $fecha = $datos['fecha'] ?? now(config('app.school_timezone'))->toDateString();
            $obs = isset($datos['observaciones']) ? trim((string) $datos['observaciones']) : '';
            $obs = $obs === '' ? null : $obs;

            $evaluacion = EvaluacionPendiente::create([
                'materia_pendiente_id' => $pendiente->id,
                'momento' => $momento,
                'nota_numerica' => $nota,
                'fecha' => $fecha,
                'observaciones' => $obs,
                'registrada_por' => $actor->id,
            ]);

            if ($nota >= CalculadorDefinitiva::NOTA_MINIMA_APROBATORIA) {
                $pendiente->forceFill([
                    'estado' => EstadoMateriaPendiente::Aprobada,
                    'resuelta_at' => now(),
                ])->save();
            } elseif ($momento === 4) {
                $pendiente->forceFill([
                    'estado' => EstadoMateriaPendiente::Reprobada,
                    'resuelta_at' => now(),
                ])->save();
            }

            NotaHistorial::create([
                'entidad_tipo' => NotaHistorial::TIPO_EVALUACION_PENDIENTE,
                'entidad_id' => $evaluacion->id,
                'inscripcion_id' => $pendiente->inscripcion_id,
                'materia_id' => $pendiente->materia_id,
                'lapso_id' => null,
                'accion' => AccionHistorialNota::Creada,
                'valor_anterior' => null,
                'valor_nuevo' => $evaluacion->snapshot(),
                'motivo' => null,
                'actor_id' => $actor->id,
            ]);

            return [
                'evaluacion' => $evaluacion,
                'materia_pendiente' => $pendiente->refresh(),
            ];
        });
    }

    /**
     * `GET /notas/secciones/{seccionId}/final-primaria`:
     * solo Primaria. Devuelve cada estudiante con sus literales L1/L2/L3,
     * `literal_sugerido` y su calificación final anual confirmada (si existe).
     *
     * @return array<string, mixed>
     */
    public function listarFinalPrimaria(User $actor, Seccion $seccion): array
    {
        $seccion->loadMissing(['periodoEscolar', 'grado.planEstudio']);

        if ($seccion->grado->planEstudio->escala !== EscalaEvaluacion::Literal) {
            $this->fallar('notas.final_primaria_solo_literal');
        }

        $lapsos = Lapso::query()
            ->where('periodo_escolar_id', $seccion->periodo_escolar_id)
            ->orderBy('numero')
            ->get()
            ->keyBy('numero');

        $inscripciones = Inscripcion::query()
            ->select('inscripciones.*')
            ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
            ->where('inscripciones.seccion_id', $seccion->id)
            ->where('inscripciones.estado', EstadoInscripcion::Activa)
            ->with(['estudiante', 'calificacionFinalPrimaria.confirmadaPor'])
            ->orderByRaw('inscripciones.numero_lista IS NULL')
            ->orderBy('inscripciones.numero_lista')
            ->orderBy('estudiantes.apellidos')
            ->orderBy('estudiantes.nombres')
            ->get();

        $notasPorInsc = NotaLapso::query()
            ->whereIn('inscripcion_id', $inscripciones->pluck('id'))
            ->get()
            ->groupBy('inscripcion_id');

        $puedeConfirmar = $seccion->periodoEscolar->estado !== EstadoPeriodo::Cerrado
            && $actor->can(Permission::NotasNotaUpdate->value)
            && (NotaPolicy::veTodas($actor) || $seccion->docente_guia_id === $actor->id);

        $estudiantes = $inscripciones->map(function (Inscripcion $insc) use ($lapsos, $notasPorInsc) {
            $notas = $notasPorInsc->get($insc->id) ?? collect();

            $literalesPorLapso = [];
            $todosLiterales = [];

            foreach ([1, 2, 3] as $num) {
                $lapsoId = $lapsos->get($num)?->id;
                $litLapso = $lapsoId !== null
                    ? $notas->where('lapso_id', $lapsoId)->pluck('nota_literal')->filter()->values()->all()
                    : [];

                $sugeridoLapso = CalculadorDefinitiva::literalSugerido($litLapso);
                $literalesPorLapso[$num] = $sugeridoLapso?->value;
                if ($sugeridoLapso !== null) {
                    $todosLiterales[] = $sugeridoLapso;
                }
            }

            $final = $insc->calificacionFinalPrimaria;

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
                'lapsos' => $literalesPorLapso,
                'literal_sugerido' => CalculadorDefinitiva::literalSugerido($todosLiterales)?->value,
                'calificacion_final' => $final !== null ? [
                    'id' => $final->id,
                    'nota_literal' => $final->nota_literal->value,
                    'apreciacion_final' => $final->apreciacion_final,
                    'confirmada_at' => $final->confirmada_at?->toJSON(),
                    'confirmada_por' => $final->confirmadaPor !== null ? [
                        'id' => $final->confirmadaPor->id,
                        'name' => $final->confirmadaPor->name,
                    ] : null,
                ] : null,
            ];
        })->values()->all();

        return [
            'seccion_id' => $seccion->id,
            'periodo_cerrado' => $seccion->periodoEscolar->estado === EstadoPeriodo::Cerrado,
            'puede_confirmar' => $puedeConfirmar,
            'estudiantes' => $estudiantes,
        ];
    }

    /**
     * `PUT /notas/secciones/{seccionId}/final-primaria`:
     * confirma en lote el literal final anual y apreciación descriptiva de Primaria.
     *
     * @param  list<array{inscripcion_id: int, nota_literal: string, apreciacion_final: string}>  $calificaciones
     * @return array{saved: int, unchanged: int}
     */
    public function guardarFinalPrimaria(User $actor, Seccion $seccion, array $calificaciones): array
    {
        return DB::transaction(function () use ($actor, $seccion, $calificaciones) {
            $seccion = Seccion::query()
                ->with(['periodoEscolar', 'grado.planEstudio'])
                ->whereKey($seccion->id)
                ->lockForUpdate()
                ->firstOrFail();

            $periodo = PeriodoEscolar::query()->whereKey($seccion->periodo_escolar_id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('notas.periodo_cerrado');
            }

            if ($seccion->grado->planEstudio->escala !== EscalaEvaluacion::Literal) {
                $this->fallar('notas.final_primaria_solo_literal');
            }

            $inscripcionIds = array_values(array_unique(array_map(fn ($c) => (int) $c['inscripcion_id'], $calificaciones)));
            $validas = Inscripcion::query()
                ->where('seccion_id', $seccion->id)
                ->where('estado', EstadoInscripcion::Activa)
                ->whereIn('id', $inscripcionIds)
                ->pluck('id')
                ->all();

            if (count($validas) !== count($inscripcionIds)) {
                $this->fallar('notas.inscripcion_no_pertenece');
            }

            $existentes = CalificacionFinalPrimaria::query()
                ->whereIn('inscripcion_id', $inscripcionIds)
                ->lockForUpdate()
                ->get()
                ->keyBy('inscripcion_id');

            $saved = 0;
            $unchanged = 0;

            foreach ($calificaciones as $fila) {
                $inscId = (int) $fila['inscripcion_id'];
                $literal = NotaLiteral::from(strtoupper(trim($fila['nota_literal'])));
                $apreciacion = trim($fila['apreciacion_final']);

                /** @var CalificacionFinalPrimaria|null $actual */
                $actual = $existentes->get($inscId);

                if ($actual !== null) {
                    $anterior = $actual->snapshot();
                    $nuevoSnap = ['nota_literal' => $literal->value, 'apreciacion_final' => $apreciacion];

                    if ($anterior === $nuevoSnap) {
                        $unchanged++;

                        continue;
                    }

                    $actual->fill([
                        'nota_literal' => $literal,
                        'apreciacion_final' => $apreciacion,
                        'confirmada_por' => $actor->id,
                        'confirmada_at' => now(),
                    ])->save();

                    NotaHistorial::create([
                        'entidad_tipo' => NotaHistorial::TIPO_FINAL_PRIMARIA,
                        'entidad_id' => $actual->id,
                        'inscripcion_id' => $inscId,
                        'materia_id' => null,
                        'lapso_id' => null,
                        'accion' => AccionHistorialNota::Actualizada,
                        'valor_anterior' => $anterior,
                        'valor_nuevo' => $actual->snapshot(),
                        'motivo' => null,
                        'actor_id' => $actor->id,
                    ]);
                    $saved++;
                } else {
                    $nueva = CalificacionFinalPrimaria::create([
                        'inscripcion_id' => $inscId,
                        'nota_literal' => $literal,
                        'apreciacion_final' => $apreciacion,
                        'confirmada_por' => $actor->id,
                        'confirmada_at' => now(),
                    ]);

                    NotaHistorial::create([
                        'entidad_tipo' => NotaHistorial::TIPO_FINAL_PRIMARIA,
                        'entidad_id' => $nueva->id,
                        'inscripcion_id' => $inscId,
                        'materia_id' => null,
                        'lapso_id' => null,
                        'accion' => AccionHistorialNota::Creada,
                        'valor_anterior' => null,
                        'valor_nuevo' => $nueva->snapshot(),
                        'motivo' => null,
                        'actor_id' => $actor->id,
                    ]);
                    $saved++;
                }
            }

            return ['saved' => $saved, 'unchanged' => $unchanged];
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
