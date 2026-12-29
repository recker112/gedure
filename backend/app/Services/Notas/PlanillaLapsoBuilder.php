<?php

namespace App\Services\Notas;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Permission;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\Seccion;
use App\Models\Notas\EvaluacionParcial;
use App\Models\Notas\NotaLapso;
use App\Models\User;

/**
 * Construye la vista de planilla de carga de notas definitivas de un lapso.
 */
class PlanillaLapsoBuilder
{
    /**
     * @return array<string, mixed>
     */
    public function construir(
        User $actor,
        Seccion $seccion,
        Materia $materia,
        Lapso $lapso,
        EscalaEvaluacion $escala,
    ): array {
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

        $notas = NotaLapso::query()
            ->whereIn('inscripcion_id', $inscripciones->pluck('id'))
            ->where('materia_id', $materia->id)
            ->where('lapso_id', $lapso->id)
            ->with('cargadaPor')
            ->get()
            ->keyBy('inscripcion_id');

        $puedeEditar = $seccion->periodoEscolar->estado !== EstadoPeriodo::Cerrado
            && $lapso->estado === EstadoLapso::Activo
            && (bool) $lapso->carga_abierta
            && $actor->can(Permission::NotasNotaUpdate->value);

        $puedeCorregir = $actor->can(Permission::NotasNotaCorregir->value);

        $filas = $inscripciones->map(function (Inscripcion $insc) use ($notas) {
            /** @var NotaLapso|null $nota */
            $nota = $notas->get($insc->id);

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
                'nota' => $nota !== null ? [
                    'id' => $nota->id,
                    'nota_numerica' => $nota->nota_numerica,
                    'nota_literal' => $nota->nota_literal?->value,
                    'descripcion' => $nota->descripcion,
                    'origen' => $nota->origen->value,
                    'cargada_por' => $nota->cargadaPor !== null ? [
                        'id' => $nota->cargadaPor->id,
                        'name' => $nota->cargadaPor->name,
                    ] : null,
                    'updated_at' => $nota->updated_at?->toJSON(),
                ] : null,
            ];
        })->values()->all();

        $tieneCuaderno = $escala === EscalaEvaluacion::Numerica
            && EvaluacionParcial::query()
                ->where('seccion_id', $seccion->id)
                ->where('materia_id', $materia->id)
                ->where('lapso_id', $lapso->id)
                ->exists();

        return [
            'seccion' => [
                'id' => $seccion->id,
                'letra' => $seccion->letra,
                'codigo' => $seccion->codigo,
                'grado' => $seccion->grado->nombre,
                'plan' => $seccion->grado->planEstudio->nombre,
                'nivel' => $seccion->grado->planEstudio->nivel->value,
                'escala' => $escala->value,
            ],
            'periodo_escolar' => [
                'id' => $seccion->periodoEscolar->id,
                'nombre' => $seccion->periodoEscolar->nombre,
                'estado' => $seccion->periodoEscolar->estado->value,
            ],
            'materia' => [
                'id' => $materia->id,
                'codigo' => $materia->codigo,
                'nombre' => $materia->nombre,
                'nombre_corto' => $materia->nombre_corto,
                'es_pasantia' => (bool) $materia->es_pasantia,
            ],
            'lapso' => [
                'id' => $lapso->id,
                'numero' => $lapso->numero,
                'nombre' => $lapso->nombre,
                'estado' => $lapso->estado->value,
                'carga_abierta' => (bool) $lapso->carga_abierta,
            ],
            'puede_editar' => $puedeEditar,
            'puede_corregir' => $puedeCorregir,
            'tiene_cuaderno' => $tieneCuaderno,
            'total_estudiantes' => count($filas),
            'total_cargadas' => $notas->count(),
            'estudiantes' => $filas,
        ];
    }
}
