<?php

namespace App\Services\Notas\Cierre;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Notas\AccionHistorialNota;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\MateriaPendiente;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Notas\EvaluacionPendiente;
use App\Models\Notas\NotaHistorial;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Models\User;
use App\Services\Notas\CalculadorDefinitiva;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Revisiones finales (1.ª y 2.ª forma) y listado de materias pendientes
 * por sección en Media Técnica (`docs/fases/fase-3-notas.md §4.3`).
 */
class RevisionFinalService
{
    /**
     * `GET /notas/secciones/{seccionId}/revisiones`: lista los estudiantes de
     * Media Técnica con materias reprobadas (`promedio < 10`), sus revisiones
     * registradas y las materias pendientes con sus momentos `1..4`.
     *
     * @return array<string, mixed>
     */
    public function listar(Seccion $seccion): array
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
        $notasPorInsc = NotaLapso::query()->whereIn('inscripcion_id', $inscIds)->get()->groupBy('inscripcion_id');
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
    public function guardar(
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

                $this->registrarHistorial($existente, $inscripcion->id, $materia->id, AccionHistorialNota::Actualizada, $anterior, $actor);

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

            $this->registrarHistorial($revision, $inscripcion->id, $materia->id, AccionHistorialNota::Creada, null, $actor);

            return $revision;
        });
    }

    /**
     * @param  array<string, mixed>|null  $anterior
     */
    private function registrarHistorial(
        RevisionFinal $revision,
        int $inscripcionId,
        int $materiaId,
        AccionHistorialNota $accion,
        ?array $anterior,
        User $actor,
    ): void {
        NotaHistorial::create([
            'entidad_tipo' => NotaHistorial::TIPO_REVISION_FINAL,
            'entidad_id' => $revision->id,
            'inscripcion_id' => $inscripcionId,
            'materia_id' => $materiaId,
            'lapso_id' => null,
            'accion' => $accion,
            'valor_anterior' => $anterior,
            'valor_nuevo' => $revision->snapshot(),
            'motivo' => null,
            'actor_id' => $actor->id,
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
