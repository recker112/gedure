<?php

namespace App\Services\Documentos;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Notas\NotaLiteral;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\MateriaPendiente;
use App\Models\Academico\PensumMateria;
use App\Models\Documentos\ConfiguracionPlantel;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Services\Notas\CalculadorDefinitiva;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * Construye el payload canónico y el `hash_datos` de una boleta escolar
 * acumulativa hasta `lapso_hasta` (1, 2 o 3) para Media Técnica y Primaria
 * (docs/fases/fase-4-documentos.md §4.1).
 */
class BoletaDataBuilder
{
    /**
     * Construye todos los datos listos para pasar a la vista Blade de DomPDF
     * junto con el `hash_datos` determinista y la escala de evaluación.
     *
     * @return array{
     *     escala: EscalaEvaluacion,
     *     hash_datos: string,
     *     vista: array<string, mixed>
     * }
     */
    public function construir(
        Inscripcion $inscripcion,
        int $lapsoHasta,
        ?ConfiguracionPlantel $plantel = null,
        ?string $observacion = null,
    ): array {
        $inscripcion->loadMissing([
            'estudiante',
            'periodoEscolar.lapsos',
            'seccion.grado.planEstudio',
            'seccion.grado.pensum.materia',
            'seccion.docenteGuia:id,name',
            'notasLapso',
            'revisionesFinales',
            'materiasPendientes.materia',
            'materiasPendientes.evaluaciones',
            'calificacionFinalPrimaria',
        ]);

        $plantel ??= ConfiguracionPlantel::actual();
        $seccion = $inscripcion->seccion;
        $grado = $seccion->grado;
        $plan = $grado->planEstudio;
        $escala = $plan->escala;

        $lapsosPorNumero = $inscripcion->periodoEscolar->lapsos->keyBy('numero');
        $materiasPensum = $grado->pensum->sortBy('orden')->values();
        $obsNormalizada = $this->normalizarObservacion($observacion);

        $hashDatos = $this->calcularHash(
            $inscripcion,
            $lapsoHasta,
            $lapsosPorNumero,
            $materiasPensum,
            $inscripcion->notasLapso,
            $inscripcion->revisionesFinales,
            $obsNormalizada,
        );

        $esNumerica = $escala === EscalaEvaluacion::Numerica;
        $bloqueNotas = $esNumerica
            ? $this->construirMediaTecnica($lapsoHasta, $lapsosPorNumero, $materiasPensum, $inscripcion->notasLapso, $inscripcion->revisionesFinales)
            : $this->construirPrimaria($lapsoHasta, $lapsosPorNumero, $materiasPensum, $inscripcion->notasLapso, $inscripcion);

        $pendientes = $esNumerica
            ? $this->formatearPendientes($inscripcion->materiasPendientes)
            : [];

        $tz = (string) config('app.school_timezone', 'America/Caracas');
        $fechaEmision = Carbon::now($tz)->format('d/m/Y h:i A');

        return [
            'escala' => $escala,
            'hash_datos' => $hashDatos,
            'vista' => [
                'plantel' => $this->formatearPlantel($plantel),
                'estudiante' => [
                    'nombres' => $inscripcion->estudiante->nombres,
                    'apellidos' => $inscripcion->estudiante->apellidos,
                    'nombre_completo' => trim($inscripcion->estudiante->apellidos.', '.$inscripcion->estudiante->nombres),
                    'cedula' => trim(($inscripcion->estudiante->nacionalidad?->value ?? 'V').'-'.$inscripcion->estudiante->cedula),
                    'numero_lista' => $inscripcion->numero_lista,
                ],
                'academico' => [
                    'periodo' => $inscripcion->periodoEscolar->nombre,
                    'plan' => $plan->nombre,
                    'codigo_ministerio' => $plan->codigo_ministerio,
                    'grado' => $grado->nombre,
                    'seccion' => $seccion->letra,
                    'docente_guia' => $seccion->docenteGuia?->name,
                    'lapso_hasta' => $lapsoHasta,
                    'etiqueta_corte' => $this->etiquetaCorte($lapsoHasta),
                ],
                'notas' => $bloqueNotas,
                'pendientes' => $pendientes,
                'leyenda_literales' => $esNumerica ? [] : $this->leyendaLiterales(),
                'observacion' => $obsNormalizada,
                'fecha_emision' => $fechaEmision,
                'codigo_control' => strtoupper(substr($hashDatos, 0, 10)),
            ],
        ];
    }

    /**
     * Calcula el SHA-256 determinista del contenido académico de una boleta
     * sin disparar consultas adicionales (apto para listados masivos).
     *
     * @param  Collection<int, Lapso>  $lapsosPorNumero
     * @param  Collection<int, PensumMateria>  $materiasPensum
     * @param  Collection<int, NotaLapso>  $notas
     * @param  Collection<int, RevisionFinal>  $revisiones
     */
    public function calcularHash(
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
            'observacion' => $this->normalizarObservacion($observacion),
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

    /**
     * @param  Collection<int, Lapso>  $lapsosPorNumero
     * @param  Collection<int, PensumMateria>  $materiasPensum
     * @param  Collection<int, NotaLapso>  $notas
     * @param  Collection<int, RevisionFinal>  $revisiones
     * @return array<string, mixed>
     */
    private function construirMediaTecnica(
        int $lapsoHasta,
        Collection $lapsosPorNumero,
        Collection $materiasPensum,
        Collection $notas,
        Collection $revisiones,
    ): array {
        $notasIndex = $notas->keyBy(fn (NotaLapso $n) => "{$n->materia_id}:{$n->lapso_id}");
        $revsPorMateria = $revisiones->groupBy('materia_id');

        $filas = [];
        $acumLapsos = [1 => [], 2 => [], 3 => []];
        $definitivas = [];
        $aprobadas = 0;
        $reprobadas = 0;
        $sinCompletar = 0;

        foreach ($materiasPensum as $pm) {
            $valores = [];
            for ($num = 1; $num <= 3; $num++) {
                if ($num > $lapsoHasta) {
                    $valores[$num] = null;

                    continue;
                }
                $lapso = $lapsosPorNumero->get($num);
                $valor = $lapso ? $notasIndex->get("{$pm->materia_id}:{$lapso->id}")?->nota_numerica : null;
                $valores[$num] = $valor;
                if ($valor !== null) {
                    $acumLapsos[$num][] = $valor;
                }
            }

            $calculo = null;
            $revF1 = null;
            $revF2 = null;

            if ($lapsoHasta === 3) {
                $revs = $revsPorMateria->get($pm->materia_id) ?? collect();
                $revF1 = $revs->firstWhere('forma', 1)?->nota_numerica;
                $revF2 = $revs->firstWhere('forma', 2)?->nota_numerica;

                $calculo = CalculadorDefinitiva::definitivaNumerica(
                    [$valores[1], $valores[2], $valores[3]],
                    $revF1,
                    $revF2,
                );

                if ($calculo['definitiva'] !== null) {
                    $definitivas[] = $calculo['definitiva'];
                    if ($calculo['aprobada']) {
                        $aprobadas++;
                    } else {
                        $reprobadas++;
                    }
                } else {
                    $sinCompletar++;
                }
            }

            $filas[] = [
                'materia' => $pm->materia->nombre,
                'nombre_corto' => $pm->materia->nombre_corto,
                'es_pasantia' => (bool) $pm->materia->es_pasantia,
                'l1' => $valores[1],
                'l2' => $valores[2],
                'l3' => $valores[3],
                'promedio' => $calculo['promedio_final'] ?? null,
                'revision_f1' => $revF1,
                'revision_f2' => $revF2,
                'definitiva' => $calculo['definitiva'] ?? null,
                'aprobada' => $calculo['aprobada'] ?? null,
                'con_revision' => $calculo['con_revision'] ?? false,
            ];
        }

        $promediosLapso = [];
        for ($num = 1; $num <= 3; $num++) {
            $promediosLapso[$num] = ($num <= $lapsoHasta && $acumLapsos[$num] !== [])
                ? round(array_sum($acumLapsos[$num]) / count($acumLapsos[$num]), 2)
                : null;
        }

        return [
            'filas' => $filas,
            'promedios_lapso' => $promediosLapso,
            'promedio_general' => $definitivas !== [] ? round(array_sum($definitivas) / count($definitivas), 2) : null,
            'aprobadas' => $aprobadas,
            'reprobadas' => $reprobadas,
            'sin_completar' => $sinCompletar,
        ];
    }

    /**
     * @param  Collection<int, Lapso>  $lapsosPorNumero
     * @param  Collection<int, PensumMateria>  $materiasPensum
     * @param  Collection<int, NotaLapso>  $notas
     * @return array<string, mixed>
     */
    private function construirPrimaria(
        int $lapsoHasta,
        Collection $lapsosPorNumero,
        Collection $materiasPensum,
        Collection $notas,
        Inscripcion $inscripcion,
    ): array {
        $notasIndex = $notas->keyBy(fn (NotaLapso $n) => "{$n->materia_id}:{$n->lapso_id}");

        $filas = [];
        $informesPorLapso = [];
        for ($num = 1; $num <= $lapsoHasta; $num++) {
            $informesPorLapso[$num] = [];
        }

        foreach ($materiasPensum as $pm) {
            $literales = [1 => null, 2 => null, 3 => null];

            for ($num = 1; $num <= $lapsoHasta; $num++) {
                $lapso = $lapsosPorNumero->get($num);
                $nota = $lapso ? $notasIndex->get("{$pm->materia_id}:{$lapso->id}") : null;
                $lit = $nota?->nota_literal?->value;
                $literales[$num] = $lit;

                if ($lit !== null || ($nota?->descripcion !== null && trim($nota->descripcion) !== '')) {
                    $informesPorLapso[$num][] = [
                        'materia' => $pm->materia->nombre,
                        'literal' => $lit,
                        'descripcion' => $nota?->descripcion,
                    ];
                }
            }

            $filas[] = [
                'materia' => $pm->materia->nombre,
                'l1' => $literales[1],
                'l2' => $literales[2],
                'l3' => $literales[3],
            ];
        }

        $final = ($lapsoHasta === 3 && $inscripcion->calificacionFinalPrimaria)
            ? [
                'literal' => $inscripcion->calificacionFinalPrimaria->nota_literal->value,
                'descripcion_literal' => $inscripcion->calificacionFinalPrimaria->nota_literal->label(),
                'apreciacion_final' => $inscripcion->calificacionFinalPrimaria->apreciacion_final,
            ]
            : null;

        return [
            'filas' => $filas,
            'informes_por_lapso' => $informesPorLapso,
            'final_anual' => $final,
        ];
    }

    /**
     * @param  Collection<int, MateriaPendiente>  $pendientes
     * @return list<array<string, mixed>>
     */
    private function formatearPendientes(Collection $pendientes): array
    {
        return $pendientes->sortBy('id')->map(function (MateriaPendiente $mp): array {
            $momentos = $mp->evaluaciones->sortBy('momento')
                ->map(fn ($ev) => [
                    'momento' => $ev->momento,
                    'nota' => $ev->nota_numerica,
                ])
                ->values()
                ->all();

            return [
                'materia' => $mp->materia->nombre,
                'estado' => $mp->estado->value,
                'momentos' => $momentos,
            ];
        })->values()->all();
    }

    /** @return array<string, mixed> */
    private function formatearPlantel(ConfiguracionPlantel $plantel): array
    {
        $rutaEscudo = $plantel->rutaEscudoAbsoluta();
        $escudoDataUri = null;
        if ($rutaEscudo !== null && is_file($rutaEscudo)) {
            $bytes = @file_get_contents($rutaEscudo);
            if ($bytes !== false && $bytes !== '') {
                $escudoDataUri = 'data:image/png;base64,'.base64_encode($bytes);
            }
        }

        return [
            'nombre' => $plantel->nombre,
            'nombre_corto' => $plantel->nombre_corto,
            'codigo_dea' => $plantel->codigo_dea,
            'rif' => $plantel->rif,
            'dependencia' => $plantel->dependencia,
            'direccion' => $plantel->direccion,
            'telefono' => $plantel->telefono,
            'correo' => $plantel->correo,
            'zona_educativa' => $plantel->zona_educativa,
            'director_nombre' => $plantel->director_nombre,
            'director_cedula' => $plantel->director_cedula,
            'coordinador_evaluacion_nombre' => $plantel->coordinador_evaluacion_nombre,
            'coordinador_evaluacion_cedula' => $plantel->coordinador_evaluacion_cedula,
            'escudo_data_uri' => $escudoDataUri,
        ];
    }

    /** @return list<array{literal: string, descripcion: string}> */
    private function leyendaLiterales(): array
    {
        return array_map(
            fn (NotaLiteral $lit) => ['literal' => $lit->value, 'descripcion' => $lit->label()],
            NotaLiteral::cases(),
        );
    }

    private function etiquetaCorte(int $lapsoHasta): string
    {
        return match ($lapsoHasta) {
            1 => '1.º Lapso',
            2 => 'Acumulado hasta 2.º Lapso',
            default => 'Boleta Final · 3.º Lapso',
        };
    }

    private function normalizarObservacion(?string $observacion): ?string
    {
        if ($observacion === null) {
            return null;
        }

        $limpia = trim($observacion);

        return $limpia === '' ? null : $limpia;
    }
}
