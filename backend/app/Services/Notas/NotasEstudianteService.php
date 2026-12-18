<?php

namespace App\Services\Notas;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoPeriodo;
use App\Models\Academico\Inscripcion;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Models\Usuarios\Estudiante;
use Illuminate\Support\Collection;

/**
 * Consulta consolidada de calificaciones de un estudiante para su representante
 * (`GET /mis-estudiantes/{id}/notas`, docs/fases/fase-3-notas.md §4.4).
 */
class NotasEstudianteService
{
    /**
     * Devuelve el historial de notas del estudiante en el periodo seleccionado
     * (por defecto el periodo activo o el más reciente con inscripción).
     *
     * @return array<string, mixed>
     */
    public function consultar(Estudiante $estudiante, ?int $periodoId = null): array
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
