<?php

namespace App\Services\Notas;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Models\Academico\Asignacion;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Seccion;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Models\User;
use App\Policies\Notas\NotaPolicy;

/**
 * Sábana digital consolidada por sección (`GET /notas/secciones/{seccionId}/sabana`,
 * docs/fases/fase-3-notas.md §4.4).
 */
class SabanaService
{
    /**
     * Matriz consolidada de la sección: lapsos, materias y por cada estudiante
     * sus calificaciones L1/L2/L3, promedio, revisiones, definitiva y pendientes
     * (o calificación final anual en Primaria).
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
}
