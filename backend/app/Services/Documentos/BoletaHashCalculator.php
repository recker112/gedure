<?php

namespace App\Services\Documentos;

use App\Enums\Academico\EscalaEvaluacion;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\PensumMateria;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use Illuminate\Support\Collection;

/**
 * Calcula el SHA-256 determinista del contenido académico de una boleta
 * escolar sin disparar consultas adicionales.
 */
class BoletaHashCalculator
{
    /**
     * @param  Collection<int, Lapso>  $lapsosPorNumero
     * @param  Collection<int, PensumMateria>  $materiasPensum
     * @param  Collection<int, NotaLapso>  $notas
     * @param  Collection<int, RevisionFinal>  $revisiones
     */
    public function calcular(
        Inscripcion $inscripcion,
        int $lapsoHasta,
        Collection $lapsosPorNumero,
        Collection $materiasPensum,
        Collection $notas,
        Collection $revisiones,
        ?string $observacion = null,
    ): string {
        $escala = $inscripcion->seccion->grado->planEstudio->escala;
        $esNumerica = $escala === EscalaEvaluacion::Numerica;

        $notasIndex = $notas->keyBy(fn (NotaLapso $n) => "{$n->materia_id}:{$n->lapso_id}");
        $revsPorMateria = $revisiones->groupBy('materia_id');

        $filas = [];
        foreach ($materiasPensum as $pm) {
            $porLapso = [];
            for ($num = 1; $num <= $lapsoHasta; $num++) {
                $lapso = $lapsosPorNumero->get($num);
                $nota = $lapso ? $notasIndex->get("{$pm->materia_id}:{$lapso->id}") : null;
                $porLapso[$num] = $esNumerica
                    ? ['n' => $nota?->nota_numerica]
                    : ['l' => $nota?->nota_literal?->value, 'd' => $nota?->descripcion];
            }

            $rev = null;
            if ($esNumerica && $lapsoHasta === 3) {
                $revs = $revsPorMateria->get($pm->materia_id) ?? collect();
                $rev = [
                    'f1' => $revs->firstWhere('forma', 1)?->nota_numerica,
                    'f2' => $revs->firstWhere('forma', 2)?->nota_numerica,
                ];
            }

            $filas[] = [
                'm' => $pm->materia_id,
                'lapsos' => $porLapso,
                'rev' => $rev,
            ];
        }

        $pendientes = [];
        if ($esNumerica) {
            foreach ($inscripcion->materiasPendientes->sortBy('id') as $mp) {
                $pendientes[] = [
                    'm' => $mp->materia_id,
                    'e' => $mp->estado->value,
                    'ev' => $mp->evaluaciones->sortBy('momento')
                        ->map(fn ($ev) => [$ev->momento, $ev->nota_numerica])
                        ->values()
                        ->all(),
                ];
            }
        }

        $finalPrimaria = (! $esNumerica && $lapsoHasta === 3 && $inscripcion->calificacionFinalPrimaria)
            ? [
                'l' => $inscripcion->calificacionFinalPrimaria->nota_literal->value,
                'a' => $inscripcion->calificacionFinalPrimaria->apreciacion_final,
            ]
            : null;

        $canonico = [
            'v' => 1,
            'lapso_hasta' => $lapsoHasta,
            'observacion' => self::normalizarObservacion($observacion),
            'seccion_id' => $inscripcion->seccion_id,
            'numero_lista' => $inscripcion->numero_lista,
            'estudiante' => [
                'cedula' => $inscripcion->estudiante->cedula,
                'nacionalidad' => $inscripcion->estudiante->nacionalidad?->value,
                'nombres' => $inscripcion->estudiante->nombres,
                'apellidos' => $inscripcion->estudiante->apellidos,
            ],
            'filas' => $filas,
            'pendientes' => $pendientes,
            'final_primaria' => $finalPrimaria,
        ];

        return hash('sha256', json_encode($canonico, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
    }

    public static function normalizarObservacion(?string $observacion): ?string
    {
        if ($observacion === null) {
            return null;
        }

        $limpia = trim($observacion);

        return $limpia === '' ? null : $limpia;
    }
}
