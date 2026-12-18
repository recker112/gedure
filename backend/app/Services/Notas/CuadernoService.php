<?php

namespace App\Services\Notas;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Notas\AccionHistorialNota;
use App\Enums\Notas\OrigenNota;
use App\Enums\Permission;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Notas\CalificacionParcial;
use App\Models\Notas\EvaluacionParcial;
use App\Models\Notas\NotaLapso;
use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Cuaderno de evaluaciones parciales opcional (enfoque híbrido,
 * docs/fases/fase-3-notas.md §2.2, §2.3 y §4.2).
 */
class CuadernoService
{
    public function __construct(private readonly NotaLapsoService $notasLapso) {}

    /**
     * `GET /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}`:
     * matriz completa del cuaderno con acumulado ponderado y nota proyectada.
     *
     * @return array<string, mixed>
     */
    public function ver(User $actor, Seccion $seccion, Materia $materia, Lapso $lapso): array
    {
        $escala = $this->notasLapso->validarContexto($seccion, $materia, $lapso);

        if ($escala !== EscalaEvaluacion::Numerica) {
            $this->fallar('notas.cuaderno_solo_numerica');
        }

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

    /**
     * `POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/evaluaciones`.
     *
     * @param  array{titulo: string, fecha?: string|null, porcentaje: int, orden?: int|null}  $datos
     */
    public function crearEvaluacion(
        User $actor,
        Seccion $seccion,
        Materia $materia,
        Lapso $lapso,
        array $datos,
    ): EvaluacionParcial {
        $escala = $this->notasLapso->validarContexto($seccion, $materia, $lapso);

        if ($escala !== EscalaEvaluacion::Numerica) {
            $this->fallar('notas.cuaderno_solo_numerica');
        }

        return DB::transaction(function () use ($actor, $seccion, $materia, $lapso, $datos) {
            $this->exigirLapsoAbiertoParaCuaderno($seccion, $lapso);

            $existentes = EvaluacionParcial::query()
                ->where('seccion_id', $seccion->id)
                ->where('materia_id', $materia->id)
                ->where('lapso_id', $lapso->id)
                ->lockForUpdate()
                ->get(['porcentaje', 'orden']);

            $porcentaje = (int) $datos['porcentaje'];
            $sumaActual = (int) $existentes->sum('porcentaje');

            if ($sumaActual + $porcentaje > 100) {
                $this->fallar('notas.cuaderno_porcentaje_excedido');
            }

            $orden = isset($datos['orden'])
                ? (int) $datos['orden']
                : ((int) ($existentes->max('orden') ?? 0) + 1);

            return EvaluacionParcial::create([
                'seccion_id' => $seccion->id,
                'materia_id' => $materia->id,
                'lapso_id' => $lapso->id,
                'titulo' => trim($datos['titulo']),
                'fecha' => $datos['fecha'] ?? null,
                'porcentaje' => $porcentaje,
                'orden' => $orden,
                'creada_por' => $actor->id,
            ]);
        });
    }

    /**
     * `PATCH /notas/cuaderno/evaluaciones/{id}`.
     *
     * @param  array{titulo?: string, fecha?: string|null, porcentaje?: int, orden?: int}  $datos
     */
    public function actualizarEvaluacion(EvaluacionParcial $evaluacion, array $datos): EvaluacionParcial
    {
        return DB::transaction(function () use ($evaluacion, $datos) {
            $evaluacion = EvaluacionParcial::query()
                ->with(['seccion.periodoEscolar', 'lapso'])
                ->whereKey($evaluacion->id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->exigirLapsoAbiertoParaCuaderno($evaluacion->seccion, $evaluacion->lapso);

            if (array_key_exists('porcentaje', $datos)) {
                $nuevoPorcentaje = (int) $datos['porcentaje'];
                $sumaOtras = (int) EvaluacionParcial::query()
                    ->where('seccion_id', $evaluacion->seccion_id)
                    ->where('materia_id', $evaluacion->materia_id)
                    ->where('lapso_id', $evaluacion->lapso_id)
                    ->whereKeyNot($evaluacion->id)
                    ->lockForUpdate()
                    ->sum('porcentaje');

                if ($sumaOtras + $nuevoPorcentaje > 100) {
                    $this->fallar('notas.cuaderno_porcentaje_excedido');
                }
            }

            if (isset($datos['titulo'])) {
                $datos['titulo'] = trim($datos['titulo']);
            }

            $evaluacion->fill($datos)->save();

            return $evaluacion;
        });
    }

    /** `DELETE /notas/cuaderno/evaluaciones/{id}`. */
    public function eliminarEvaluacion(EvaluacionParcial $evaluacion): void
    {
        DB::transaction(function () use ($evaluacion) {
            $evaluacion = EvaluacionParcial::query()
                ->with(['seccion.periodoEscolar', 'lapso'])
                ->whereKey($evaluacion->id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->exigirLapsoAbiertoParaCuaderno($evaluacion->seccion, $evaluacion->lapso);

            $evaluacion->delete();
        });
    }

    /**
     * `PUT /notas/cuaderno/evaluaciones/{id}/calificaciones`:
     * guarda en lote las notas parciales de una evaluación (`nota_numerica = null` limpia la celda).
     *
     * @param  list<array{inscripcion_id: int, nota_numerica: float|int|null, observacion?: string|null}>  $calificaciones
     * @return array{saved: int, deleted: int}
     */
    public function guardarCalificaciones(User $actor, EvaluacionParcial $evaluacion, array $calificaciones): array
    {
        return DB::transaction(function () use ($actor, $evaluacion, $calificaciones) {
            $evaluacion = EvaluacionParcial::query()
                ->with(['seccion.periodoEscolar', 'lapso'])
                ->whereKey($evaluacion->id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->exigirLapsoAbiertoParaCuaderno($evaluacion->seccion, $evaluacion->lapso);

            $inscripcionIds = array_values(array_unique(array_map(fn ($c) => (int) $c['inscripcion_id'], $calificaciones)));

            $validasIds = Inscripcion::query()
                ->where('seccion_id', $evaluacion->seccion_id)
                ->where('estado', EstadoInscripcion::Activa)
                ->whereIn('id', $inscripcionIds)
                ->pluck('id')
                ->all();

            if (count($validasIds) !== count($inscripcionIds)) {
                $this->fallar('notas.inscripcion_no_pertenece');
            }

            $saved = 0;
            $deleted = 0;

            foreach ($calificaciones as $fila) {
                $inscripcionId = (int) $fila['inscripcion_id'];
                $notaVal = $fila['nota_numerica'];

                if ($notaVal === null || $notaVal === '') {
                    $borradas = CalificacionParcial::query()
                        ->where('evaluacion_parcial_id', $evaluacion->id)
                        ->where('inscripcion_id', $inscripcionId)
                        ->delete();
                    $deleted += $borradas;

                    continue;
                }

                $obs = isset($fila['observacion']) ? trim((string) $fila['observacion']) : '';

                CalificacionParcial::updateOrCreate(
                    [
                        'evaluacion_parcial_id' => $evaluacion->id,
                        'inscripcion_id' => $inscripcionId,
                    ],
                    [
                        'nota_numerica' => round((float) $notaVal, 2),
                        'observacion' => $obs === '' ? null : $obs,
                        'cargada_por' => $actor->id,
                    ],
                );
                $saved++;
            }

            return ['saved' => $saved, 'deleted' => $deleted];
        });
    }

    /**
     * `POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/volcar`:
     * calcula y vuelca las definitivas del cuaderno hacia `notas_lapso` con
     * `origen = cuaderno` y `accion = volcada_cuaderno`.
     *
     * @param  list<int>|null  $inscripcionIds
     * @return array{saved: int, unchanged: int, skipped: int}
     */
    public function volcarAlLapso(
        User $actor,
        Seccion $seccion,
        Materia $materia,
        Lapso $lapso,
        ?array $inscripcionIds = null,
        bool $tratarVaciasComoCero = false,
    ): array {
        $escala = $this->notasLapso->validarContexto($seccion, $materia, $lapso);

        if ($escala !== EscalaEvaluacion::Numerica) {
            $this->fallar('notas.cuaderno_solo_numerica');
        }

        $evaluaciones = EvaluacionParcial::query()
            ->where('seccion_id', $seccion->id)
            ->where('materia_id', $materia->id)
            ->where('lapso_id', $lapso->id)
            ->get();

        if ((int) $evaluaciones->sum('porcentaje') !== 100) {
            $this->fallar('notas.cuaderno_requiere_100');
        }

        $inscripcionesQuery = Inscripcion::query()
            ->where('seccion_id', $seccion->id)
            ->where('estado', EstadoInscripcion::Activa);

        if ($inscripcionIds !== null && $inscripcionIds !== []) {
            $inscripcionesQuery->whereIn('id', $inscripcionIds);
        }

        $inscripciones = $inscripcionesQuery->pluck('id')->map(fn ($id) => (int) $id)->all();

        $calificaciones = CalificacionParcial::query()
            ->whereIn('evaluacion_parcial_id', $evaluaciones->pluck('id'))
            ->whereIn('inscripcion_id', $inscripciones)
            ->get()
            ->groupBy('inscripcion_id');

        $filasParaGuardar = [];
        $skipped = 0;

        foreach ($inscripciones as $inscripcionId) {
            $celdas = ($calificaciones->get($inscripcionId) ?? collect())->keyBy('evaluacion_parcial_id');

            $items = $evaluaciones->map(fn (EvaluacionParcial $ev) => [
                'porcentaje' => $ev->porcentaje,
                'nota' => $celdas->has($ev->id) ? (float) $celdas->get($ev->id)->nota_numerica : null,
            ])->all();

            $definitiva = CalculadorDefinitiva::definitivaDesdeParciales($items, $tratarVaciasComoCero);

            if ($definitiva === null) {
                $skipped++;

                continue;
            }

            $filasParaGuardar[] = [
                'inscripcion_id' => $inscripcionId,
                'nota_numerica' => $definitiva,
            ];
        }

        if ($filasParaGuardar === []) {
            $this->fallar('notas.cuaderno_sin_calificaciones_volcar');
        }

        $resumen = $this->notasLapso->guardarLote(
            $actor,
            $seccion,
            $materia,
            $lapso,
            $filasParaGuardar,
            OrigenNota::Cuaderno,
            AccionHistorialNota::VolcadaCuaderno,
            AccionHistorialNota::VolcadaCuaderno,
        );

        return [
            'saved' => $resumen['saved'],
            'unchanged' => $resumen['unchanged'],
            'skipped' => $skipped,
        ];
    }

    private function exigirLapsoAbiertoParaCuaderno(Seccion $seccion, Lapso $lapso): void
    {
        $periodo = PeriodoEscolar::query()->whereKey($seccion->periodo_escolar_id)->lockForUpdate()->firstOrFail();
        $lapsoLocked = Lapso::query()->whereKey($lapso->id)->lockForUpdate()->firstOrFail();

        if ($periodo->estado === EstadoPeriodo::Cerrado) {
            $this->fallar('notas.periodo_cerrado');
        }

        if ($lapsoLocked->estado === EstadoLapso::Cerrado) {
            $this->fallar('notas.cuaderno_lapso_cerrado');
        }
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
