<?php

namespace App\Services\Notas;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Academico\NivelEducativo;
use App\Models\Academico\Lapso;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Notas\EvaluacionParcial;
use App\Models\Notas\NotaLapso;
use App\Models\User;
use App\Policies\Notas\NotaPolicy;
use Illuminate\Database\Eloquent\Builder;

/**
 * Resumen para el Hub de carga de notas (`GET /notas/panel`), acotado al
 * profesor o con visión global según `NotaPolicy::veTodas()`.
 */
class PanelNotasService
{
    /**
     * `GET /notas/panel`: periodo, lapsos y tarjetas de secciones/materias
     * accesibles con progreso de carga (`cargadas / total_estudiantes`).
     *
     * @return array<string, mixed>
     */
    public function resumen(User $actor, ?int $periodoId = null, ?int $lapsoId = null): array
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

        $secciones = Seccion::query()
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
            ->orderBy('secciones.letra')
            ->get();

        $seccionIds = $secciones->pluck('id')->all();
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
}
