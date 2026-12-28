<?php

namespace App\Services\Notas\Cierre;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Notas\AccionHistorialNota;
use App\Enums\Notas\NotaLiteral;
use App\Enums\Permission;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Notas\CalificacionFinalPrimaria;
use App\Models\Notas\NotaHistorial;
use App\Models\Notas\NotaLapso;
use App\Models\User;
use App\Policies\Notas\NotaPolicy;
use App\Services\Notas\CalculadorDefinitiva;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Calificación final anual y apreciación descriptiva de Primaria
 * (`docs/fases/fase-3-notas.md §4.3`).
 */
class FinalPrimariaService
{
    /**
     * `GET /notas/secciones/{seccionId}/final-primaria`:
     * solo Primaria. Devuelve cada estudiante con sus literales L1/L2/L3,
     * `literal_sugerido` y su calificación final anual confirmada (si existe).
     *
     * @return array<string, mixed>
     */
    public function listar(User $actor, Seccion $seccion): array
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
    public function guardar(User $actor, Seccion $seccion, array $calificaciones): array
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

                    $this->registrarHistorial($actual, $inscId, AccionHistorialNota::Actualizada, $anterior, $actor);
                    $saved++;
                } else {
                    $nueva = CalificacionFinalPrimaria::create([
                        'inscripcion_id' => $inscId,
                        'nota_literal' => $literal,
                        'apreciacion_final' => $apreciacion,
                        'confirmada_por' => $actor->id,
                        'confirmada_at' => now(),
                    ]);

                    $this->registrarHistorial($nueva, $inscId, AccionHistorialNota::Creada, null, $actor);
                    $saved++;
                }
            }

            return ['saved' => $saved, 'unchanged' => $unchanged];
        });
    }

    /**
     * @param  array<string, mixed>|null  $anterior
     */
    private function registrarHistorial(
        CalificacionFinalPrimaria $registro,
        int $inscripcionId,
        AccionHistorialNota $accion,
        ?array $anterior,
        User $actor,
    ): void {
        NotaHistorial::create([
            'entidad_tipo' => NotaHistorial::TIPO_FINAL_PRIMARIA,
            'entidad_id' => $registro->id,
            'inscripcion_id' => $inscripcionId,
            'materia_id' => null,
            'lapso_id' => null,
            'accion' => $accion,
            'valor_anterior' => $anterior,
            'valor_nuevo' => $registro->snapshot(),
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
