<?php

namespace App\Services\Notas;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Permission;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\Seccion;
use App\Models\Notas\CalificacionParcial;
use App\Models\Notas\EvaluacionParcial;
use App\Models\Notas\NotaLapso;
use App\Models\User;

/**
 * Construye la matriz del cuaderno de evaluaciones parciales con acumulado
 * ponderado y nota proyectada.
 */
class CuadernoVistaBuilder
{
    /**
     * @return array<string, mixed>
     */
    public function construir(User $actor, Seccion $seccion, Materia $materia, Lapso $lapso): array
    {
        $evaluaciones = EvaluacionParcial::query()
            ->where('seccion_id', $seccion->id)
            ->where('materia_id', $materia->id)
            ->where('lapso_id', $lapso->id)
            ->orderBy('orden')
            ->orderBy('id')
            ->get();

        $porcentajeTotal = (int) $evaluaciones->sum('porcentaje');

        $inscripciones = Inscripcion::query()
            ->select('inscripciones.*')
            ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
            ->where('inscripciones.seccion_id', $seccion->id)
            ->where('inscripciones.estado', EstadoInscripcion::Activa)
            ->with('estudiante')
            ->orderByRaw('inscripciones.numero_lista IS NULL')
            ->orderBy('inscripciones.numero_lista')
            ->orderBy('estudiantes.apellidos')
            ->orderBy('estudiantes.nombres')
            ->get();

        $calificaciones = $evaluaciones->isEmpty()
            ? collect()
            : CalificacionParcial::query()
                ->whereIn('evaluacion_parcial_id', $evaluaciones->pluck('id'))
                ->whereIn('inscripcion_id', $inscripciones->pluck('id'))
                ->get()
                ->groupBy('inscripcion_id');

        $notasLapso = NotaLapso::query()
            ->whereIn('inscripcion_id', $inscripciones->pluck('id'))
            ->where('materia_id', $materia->id)
            ->where('lapso_id', $lapso->id)
            ->get()
            ->keyBy('inscripcion_id');

        $puedeEditar = $seccion->periodoEscolar->estado !== EstadoPeriodo::Cerrado
            && $lapso->estado !== EstadoLapso::Cerrado
            && $actor->can(Permission::NotasNotaUpdate->value);

        $puedeVolcar = $porcentajeTotal === 100
            && $seccion->periodoEscolar->estado !== EstadoPeriodo::Cerrado
            && $lapso->estado === EstadoLapso::Activo
            && (bool) $lapso->carga_abierta
            && $actor->can(Permission::NotasNotaUpdate->value);

        $estudiantes = $inscripciones->map(function (Inscripcion $insc) use ($evaluaciones, $calificaciones, $notasLapso) {
            $celdas = ($calificaciones->get($insc->id) ?? collect())->keyBy('evaluacion_parcial_id');
            $itemsCalculo = [];
            $parciales = [];
            $acumulado = 0.0;
            $faltantes = 0;

            foreach ($evaluaciones as $ev) {
                /** @var CalificacionParcial|null $cal */
                $cal = $celdas->get($ev->id);
                $notaVal = $cal !== null ? (float) $cal->nota_numerica : null;

                if ($notaVal !== null) {
                    $acumulado += $notaVal * ($ev->porcentaje / 100.0);
                } else {
                    $faltantes++;
                }

                $itemsCalculo[] = ['porcentaje' => $ev->porcentaje, 'nota' => $notaVal];
                $parciales[$ev->id] = $cal !== null ? [
                    'id' => $cal->id,
                    'nota_numerica' => (float) $cal->nota_numerica,
                    'observacion' => $cal->observacion,
                ] : null;
            }

            /** @var NotaLapso|null $notaActual */
            $notaActual = $notasLapso->get($insc->id);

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
                'calificaciones' => $parciales,
                'acumulado' => round($acumulado, 2),
                'faltantes' => $faltantes,
                'nota_proyectada' => CalculadorDefinitiva::definitivaDesdeParciales($itemsCalculo, tratarVaciasComoCero: false),
                'nota_proyectada_con_ceros' => CalculadorDefinitiva::definitivaDesdeParciales($itemsCalculo, tratarVaciasComoCero: true),
                'nota_lapso_actual' => $notaActual?->nota_numerica,
            ];
        })->values()->all();

        return [
            'seccion_id' => $seccion->id,
            'materia_id' => $materia->id,
            'lapso_id' => $lapso->id,
            'porcentaje_total' => $porcentajeTotal,
            'porcentaje_disponible' => max(0, 100 - $porcentajeTotal),
            'puede_editar' => $puedeEditar,
            'puede_volcar' => $puedeVolcar,
            'evaluaciones' => $evaluaciones->map(fn (EvaluacionParcial $e) => [
                'id' => $e->id,
                'titulo' => $e->titulo,
                'fecha' => $e->fecha?->toDateString(),
                'porcentaje' => $e->porcentaje,
                'orden' => $e->orden,
            ])->values()->all(),
            'estudiantes' => $estudiantes,
        ];
    }
}
