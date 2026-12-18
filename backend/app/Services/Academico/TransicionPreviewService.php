<?php

namespace App\Services\Academico;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\NivelEducativo;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Services\Notas\CalculadorDefinitiva;
use Illuminate\Support\Collection;

/**
 * Previsualización de transición de periodo escolar: calcula sugerencias por
 * sección y estudiante (promoción, elección de mención, egreso y materias
 * reprobadas/pendientes) sin modificar datos.
 */
class TransicionPreviewService
{
    /**
     * Calcula el mapa de sugerencias para `GET /academico/periodos/{id}/transicion`.
     *
     * @return array<string, mixed>
     */
    public function generar(PeriodoEscolar $origen, PeriodoEscolar $destino): array
    {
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

                $materiasReprobadas = $plan->nivel === NivelEducativo::MediaTecnica
                    ? $this->materiasReprobadas(
                        $grado,
                        $lapsosOrigen,
                        $notasPorInsc->get($ins->id) ?? collect(),
                        $revisionesPorInsc->get($ins->id) ?? collect(),
                    )
                    : [];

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
     * @param  Collection<int, Lapso>  $lapsosOrigen
     * @param  Collection<int, NotaLapso>  $notas
     * @param  Collection<int, RevisionFinal>  $revs
     * @return list<array{id: int, codigo: string, nombre: string, definitiva: int|null}>
     */
    private function materiasReprobadas(
        Grado $grado,
        Collection $lapsosOrigen,
        Collection $notas,
        Collection $revs,
    ): array {
        $reprobadas = [];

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
                $reprobadas[] = [
                    'id' => $mat->id,
                    'codigo' => $mat->codigo,
                    'nombre' => $mat->nombre,
                    'definitiva' => $calc['definitiva'],
                ];
            }
        }

        return $reprobadas;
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
}
