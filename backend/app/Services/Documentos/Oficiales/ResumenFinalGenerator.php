<?php

namespace App\Services\Documentos\Oficiales;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Notas\NotaLiteral;
use App\Enums\Usuarios\Sexo;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\MateriaPendiente;
use App\Models\Academico\Seccion;
use App\Models\Documentos\ConfiguracionPlantel;
use App\Models\Documentos\DocumentoEmitido;
use App\Models\Documentos\PlantillaDocumento;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Services\Notas\CalculadorDefinitiva;
use Illuminate\Support\Collection;
use PhpOffice\PhpWord\TemplateProcessor;

/**
 * Rellena la plantilla `.docx` del Resumen Final de Evaluación para una sección
 * (Media Técnica o Primaria, docs/fases/fase-4-documentos.md §5.1 y §5.3).
 */
class ResumenFinalGenerator
{
    private const MAX_MATERIAS_COLUMNAS = 15;

    /**
     * Genera el archivo `.docx` en `documentos/oficiales/{docId}.docx` y
     * devuelve la ruta relativa en disco `local`.
     */
    public function generar(
        DocumentoEmitido $documento,
        Seccion $seccion,
        PlantillaDocumento $plantilla,
        string $tipoEvaluacion = 'final',
        ?string $mesAno = null,
    ): string {
        $seccion->loadMissing([
            'periodoEscolar.lapsos',
            'grado.planEstudio',
            'grado.pensum.materia',
            'docenteGuia:id,name,username',
            'asignaciones.profesor:id,name,username',
        ]);

        $plantel = ConfiguracionPlantel::actual();
        $ahora = FormateadorDocumento::ahoraEscolar();
        $tp = new TemplateProcessor($plantilla->rutaVigenteAbsoluta());

        $inscripciones = Inscripcion::query()
            ->select('inscripciones.*')
            ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
            ->where('inscripciones.seccion_id', $seccion->id)
            ->where('inscripciones.estado', EstadoInscripcion::Activa)
            ->with([
                'estudiante',
                'notasLapso',
                'revisionesFinales',
                'materiasPendientes.materia',
                'materiasPendientes.evaluaciones',
                'calificacionFinalPrimaria',
            ])
            ->orderByRaw('inscripciones.numero_lista IS NULL')
            ->orderBy('inscripciones.numero_lista')
            ->orderBy('estudiantes.apellidos')
            ->orderBy('estudiantes.nombres')
            ->get();

        $totalM = $inscripciones->filter(fn (Inscripcion $i) => $i->estudiante->sexo === Sexo::Masculino)->count();
        $totalF = $inscripciones->filter(fn (Inscripcion $i) => $i->estudiante->sexo === Sexo::Femenino)->count();

        $tipoLabel = match ($tipoEvaluacion) {
            'revision' => 'Revisión',
            'materia_pendiente' => 'Materia Pendiente',
            default => 'Final',
        };

        $plan = $seccion->grado->planEstudio;
        $encabezado = array_merge(FormateadorDocumento::variablesPlantel($plantel, $ahora), [
            'periodo_nombre' => $seccion->periodoEscolar->nombre,
            'plan_nombre' => $plan->nombre,
            'plan_codigo_ministerio' => (string) ($plan->codigo_ministerio ?? ''),
            'grado_nombre' => $seccion->grado->nombre,
            'seccion_nombre' => $seccion->letra,
            'tipo_evaluacion' => $tipoLabel,
            'mes_ano' => ($mesAno !== null && trim($mesAno) !== '') ? trim($mesAno) : FormateadorDocumento::mesAno($ahora),
            'total_estudiantes' => (string) $inscripciones->count(),
            'total_masculino' => (string) $totalM,
            'total_femenino' => (string) $totalF,
            'docente_guia_nombre' => (string) ($seccion->docenteGuia?->name ?? ''),
            'docente_guia_cedula' => (string) ($seccion->docenteGuia?->username ?? ''),
        ]);

        if ($plan->escala === EscalaEvaluacion::Numerica) {
            $this->rellenarMediaTecnica($tp, $seccion, $inscripciones, $encabezado, $tipoEvaluacion);
        } else {
            $this->rellenarPrimaria($tp, $seccion, $inscripciones, $encabezado);
        }

        $ruta = "documentos/oficiales/{$documento->id}.docx";
        FormateadorDocumento::guardarEnDisco($tp, $ruta);

        return $ruta;
    }

    /**
     * @param  Collection<int, Inscripcion>  $inscripciones
     * @param  array<string, string>  $encabezado
     */
    private function rellenarMediaTecnica(
        TemplateProcessor $tp,
        Seccion $seccion,
        Collection $inscripciones,
        array $encabezado,
        string $tipoEvaluacion,
    ): void {
        $materias = $seccion->grado->pensum->sortBy('orden')->values();
        $lapsos = $seccion->periodoEscolar->lapsos->keyBy('numero');
        $asigPorMateria = $seccion->asignaciones->keyBy('materia_id');

        for ($i = 1; $i <= self::MAX_MATERIAS_COLUMNAS; $i++) {
            $pm = $materias->get($i - 1);
            $encabezado["mat_col_{$i}"] = $pm ? ($pm->materia->nombre_corto ?: mb_substr($pm->materia->nombre, 0, 6)) : '';
        }

        FormateadorDocumento::aplicarValores($tp, $encabezado);

        $filasEst = [];
        foreach ($inscripciones as $idx => $insc) {
            $est = $insc->estudiante;
            $notasIndex = $insc->notasLapso->keyBy(fn (NotaLapso $n) => "{$n->materia_id}:{$n->lapso_id}");
            $revsPorMateria = $insc->revisionesFinales->groupBy('materia_id');
            $pendPorMateria = $insc->materiasPendientes->keyBy('materia_id');

            $fila = [
                'est_num' => (string) ($insc->numero_lista ?? ($idx + 1)),
                'est_cedula' => trim(($est->nacionalidad?->value ?? 'V').'-'.$est->cedula),
                'est_apellidos' => $est->apellidos,
                'est_nombres' => $est->nombres,
                'est_nombre_completo' => trim($est->apellidos.', '.$est->nombres),
                'est_sexo' => (string) ($est->sexo?->value ?? ''),
                'est_fecha_nacimiento' => FormateadorDocumento::fechaCorta($est->fecha_nacimiento),
                'est_lugar_nacimiento' => (string) ($est->lugar_nacimiento ?? ''),
                'est_estado_nacimiento' => (string) ($est->estado_nacimiento ?? ''),
            ];

            $aprobadas = 0;
            $reprobadas = 0;

            for ($i = 1; $i <= self::MAX_MATERIAS_COLUMNAS; $i++) {
                $pm = $materias->get($i - 1);
                if ($pm === null) {
                    $fila["est_mat_{$i}"] = '';

                    continue;
                }

                $notaValor = $this->notaMediaTecnicaParaResumen($pm->materia_id, $lapsos, $notasIndex, $revsPorMateria, $pendPorMateria, $tipoEvaluacion);
                $fila["est_mat_{$i}"] = FormateadorDocumento::notaDosDigitos($notaValor);

                if ($notaValor !== null) {
                    if ($notaValor >= CalculadorDefinitiva::NOTA_MINIMA_APROBATORIA) {
                        $aprobadas++;
                    } else {
                        $reprobadas++;
                    }
                }
            }

            $fila['est_aprobadas'] = (string) $aprobadas;
            $fila['est_reprobadas'] = (string) $reprobadas;
            $fila['est_observacion'] = $reprobadas === 0 && $aprobadas > 0 ? 'Promovido' : ($reprobadas > 0 ? "Reprobadas: {$reprobadas}" : '');

            $filasEst[] = $fila;
        }

        $clavesEstVacias = ['est_cedula', 'est_apellidos', 'est_nombres', 'est_nombre_completo', 'est_sexo', 'est_fecha_nacimiento', 'est_lugar_nacimiento', 'est_estado_nacimiento', 'est_aprobadas', 'est_reprobadas', 'est_observacion'];
        for ($i = 1; $i <= self::MAX_MATERIAS_COLUMNAS; $i++) {
            $clavesEstVacias[] = "est_mat_{$i}";
        }
        FormateadorDocumento::clonarSiExiste($tp, 'est_num', $filasEst, $clavesEstVacias);

        $filasMat = $materias->values()->map(function ($pm, int $idx) use ($asigPorMateria): array {
            $prof = $asigPorMateria->get($pm->materia_id)?->profesor;

            return [
                'mat_num' => (string) ($idx + 1),
                'mat_codigo' => (string) ($pm->materia->codigo ?? ''),
                'mat_nombre' => $pm->materia->nombre,
                'mat_nombre_corto' => (string) ($pm->materia->nombre_corto ?? ''),
                'mat_docente_nombre' => (string) ($prof?->name ?? 'Sin asignar'),
                'mat_docente_cedula' => (string) ($prof?->username ?? ''),
            ];
        })->all();

        FormateadorDocumento::clonarSiExiste($tp, 'mat_num', $filasMat, ['mat_codigo', 'mat_nombre', 'mat_nombre_corto', 'mat_docente_nombre', 'mat_docente_cedula']);
    }

    /**
     * @param  Collection<int, Inscripcion>  $inscripciones
     * @param  array<string, string>  $encabezado
     */
    private function rellenarPrimaria(
        TemplateProcessor $tp,
        Seccion $seccion,
        Collection $inscripciones,
        array $encabezado,
    ): void {
        FormateadorDocumento::aplicarValores($tp, $encabezado);

        $lapsos = $seccion->periodoEscolar->lapsos->keyBy('numero');

        $filasEst = [];
        foreach ($inscripciones as $idx => $insc) {
            $est = $insc->estudiante;
            $litPorLapso = [];

            for ($num = 1; $num <= 3; $num++) {
                $lapso = $lapsos->get($num);
                $notasLapso = $lapso
                    ? $insc->notasLapso->where('lapso_id', $lapso->id)->pluck('nota_literal')->filter()->values()->all()
                    : [];
                $litPorLapso[$num] = $notasLapso !== []
                    ? CalculadorDefinitiva::sugerirLiteralAnual($notasLapso)?->value ?? '—'
                    : '—';
            }

            $final = $insc->calificacionFinalPrimaria;
            $literalFinal = $final?->nota_literal?->value ?? '—';
            $situacion = match ($final?->nota_literal) {
                NotaLiteral::A, NotaLiteral::B, NotaLiteral::C, NotaLiteral::D => 'Promovido',
                NotaLiteral::E => 'No promovido',
                default => 'Pendiente',
            };

            $filasEst[] = [
                'est_num' => (string) ($insc->numero_lista ?? ($idx + 1)),
                'est_cedula' => trim(($est->nacionalidad?->value ?? 'V').'-'.$est->cedula),
                'est_apellidos' => $est->apellidos,
                'est_nombres' => $est->nombres,
                'est_sexo' => (string) ($est->sexo?->value ?? ''),
                'est_fecha_nacimiento' => FormateadorDocumento::fechaCorta($est->fecha_nacimiento),
                'est_literal_l1' => $litPorLapso[1],
                'est_literal_l2' => $litPorLapso[2],
                'est_literal_l3' => $litPorLapso[3],
                'est_literal_final' => $literalFinal,
                'est_apreciacion_final' => (string) ($final?->apreciacion_final ?? ''),
                'est_situacion' => $situacion,
            ];
        }

        FormateadorDocumento::clonarSiExiste(
            $tp,
            'est_num',
            $filasEst,
            ['est_cedula', 'est_apellidos', 'est_nombres', 'est_sexo', 'est_fecha_nacimiento', 'est_literal_l1', 'est_literal_l2', 'est_literal_l3', 'est_literal_final', 'est_apreciacion_final', 'est_situacion'],
        );
    }

    /**
     * @param  Collection<int, Lapso>  $lapsos
     * @param  Collection<string, NotaLapso>  $notasIndex
     * @param  Collection<int, Collection<int, RevisionFinal>>  $revsPorMateria
     * @param  Collection<int, MateriaPendiente>  $pendPorMateria
     */
    private function notaMediaTecnicaParaResumen(
        int $materiaId,
        Collection $lapsos,
        Collection $notasIndex,
        Collection $revsPorMateria,
        Collection $pendPorMateria,
        string $tipoEvaluacion,
    ): ?int {
        $revs = $revsPorMateria->get($materiaId) ?? collect();
        $revF1 = $revs->firstWhere('forma', 1)?->nota_numerica;
        $revF2 = $revs->firstWhere('forma', 2)?->nota_numerica;

        if ($tipoEvaluacion === 'revision') {
            return $revF2 ?? $revF1;
        }

        if ($tipoEvaluacion === 'materia_pendiente') {
            $pend = $pendPorMateria->get($materiaId);
            if ($pend === null) {
                return null;
            }

            return $pend->evaluaciones->sortByDesc('momento')->first()?->nota_numerica;
        }

        $notas = [];
        for ($n = 1; $n <= 3; $n++) {
            $lapso = $lapsos->get($n);
            $notas[] = $lapso ? $notasIndex->get("{$materiaId}:{$lapso->id}")?->nota_numerica : null;
        }

        return CalculadorDefinitiva::definitivaNumerica($notas, $revF1, $revF2)['definitiva'];
    }
}
