<?php

namespace App\Services\Documentos\Oficiales;

use App\Enums\Academico\EscalaEvaluacion;
use App\Models\Academico\Inscripcion;
use App\Models\Documentos\ConfiguracionPlantel;
use App\Models\Documentos\DocumentoEmitido;
use App\Models\Documentos\PlantillaDocumento;
use App\Models\Notas\NotaLapso;
use App\Models\Usuarios\Estudiante;
use App\Services\Notas\CalculadorDefinitiva;
use Illuminate\Validation\ValidationException;
use PhpOffice\PhpWord\TemplateProcessor;

/**
 * Rellena la plantilla `.docx` de Certificación de Calificaciones (Notas
 * Certificadas) para un estudiante de Media Técnica
 * (docs/fases/fase-4-documentos.md §5.1 y §5.3).
 */
class NotasCertificadasGenerator
{
    /**
     * @param  list<int>|null  $periodoIds
     */
    public function generar(
        DocumentoEmitido $documento,
        Estudiante $estudiante,
        PlantillaDocumento $plantilla,
        ?array $periodoIds = null,
        ?string $lugarFecha = null,
    ): string {
        $query = Inscripcion::query()
            ->where('estudiante_id', $estudiante->id)
            ->whereHas('seccion.grado.planEstudio', fn ($q) => $q->where('escala', EscalaEvaluacion::Numerica->value))
            ->with([
                'periodoEscolar.lapsos',
                'seccion.grado.planEstudio',
                'seccion.grado.pensum.materia',
                'notasLapso',
                'revisionesFinales',
                'materiasPendientes.evaluaciones',
            ]);

        if ($periodoIds !== null && $periodoIds !== []) {
            $query->whereIn('periodo_escolar_id', $periodoIds);
        }

        $inscripciones = $query->get()
            ->sortBy(fn (Inscripcion $i) => sprintf('%03d-%s', $i->seccion->grado->orden, $i->periodoEscolar->fecha_inicio?->toDateString() ?? ''))
            ->values();

        if ($inscripciones->isEmpty()) {
            throw ValidationException::withMessages([
                'estudiante_id' => [__('documentos.estudiante_sin_historial_media_tecnica')],
            ]);
        }

        $plantel = ConfiguracionPlantel::actual();
        $ahora = FormateadorDocumento::ahoraEscolar();
        $planPrincipal = $inscripciones->last()->seccion->grado->planEstudio;
        $ciudad = trim((string) ($plantel->ciudad ?: $plantel->municipio ?: ''));
        $lugarFechaTexto = ($lugarFecha !== null && trim($lugarFecha) !== '')
            ? trim($lugarFecha)
            : trim(($ciudad !== '' ? "{$ciudad}, " : '').FormateadorDocumento::fechaLarga($ahora));

        $tp = new TemplateProcessor($plantilla->rutaVigenteAbsoluta());

        FormateadorDocumento::aplicarValores($tp, array_merge(FormateadorDocumento::variablesPlantel($plantel, $ahora), [
            'est_cedula' => $estudiante->cedula,
            'est_nacionalidad' => (string) ($estudiante->nacionalidad?->value ?? 'V'),
            'est_apellidos' => $estudiante->apellidos,
            'est_nombres' => $estudiante->nombres,
            'est_fecha_nacimiento' => FormateadorDocumento::fechaCorta($estudiante->fecha_nacimiento),
            'est_lugar_nacimiento' => (string) ($estudiante->lugar_nacimiento ?? ''),
            'est_estado_nacimiento' => (string) ($estudiante->estado_nacimiento ?? ''),
            'plan_nombre' => $planPrincipal->nombre,
            'plan_codigo_ministerio' => (string) ($planPrincipal->codigo_ministerio ?? ''),
            'lugar_fecha' => $lugarFechaTexto,
        ]));

        $codigoPlantel = (string) ($plantel->codigo_dea ?? '');
        $filas = [];

        foreach ($inscripciones as $insc) {
            $lapsos = $insc->periodoEscolar->lapsos->keyBy('numero');
            $notasIndex = $insc->notasLapso->keyBy(fn (NotaLapso $n) => "{$n->materia_id}:{$n->lapso_id}");
            $revsPorMateria = $insc->revisionesFinales->groupBy('materia_id');
            $mesAnoPeriodo = $insc->periodoEscolar->fecha_fin
                ? FormateadorDocumento::mesAno($insc->periodoEscolar->fecha_fin)
                : FormateadorDocumento::mesAno($ahora);

            foreach ($insc->seccion->grado->pensum->sortBy('orden') as $pm) {
                $notas = [];
                for ($n = 1; $n <= 3; $n++) {
                    $lapso = $lapsos->get($n);
                    $notas[] = $lapso ? $notasIndex->get("{$pm->materia_id}:{$lapso->id}")?->nota_numerica : null;
                }

                $revs = $revsPorMateria->get($pm->materia_id) ?? collect();
                $revF1 = $revs->firstWhere('forma', 1);
                $revF2 = $revs->firstWhere('forma', 2);

                $calculo = CalculadorDefinitiva::definitivaNumerica($notas, $revF1?->nota_numerica, $revF2?->nota_numerica);

                $tipoEval = 'F';
                $mesAno = $mesAnoPeriodo;
                if ($calculo['con_revision']) {
                    $tipoEval = 'R';
                    $ultimaRev = $revF2 ?? $revF1;
                    if ($ultimaRev?->fecha) {
                        $mesAno = FormateadorDocumento::mesAno($ultimaRev->fecha);
                    }
                }

                $filas[] = [
                    'fila_grado' => $insc->seccion->grado->nombre,
                    'fila_periodo' => $insc->periodoEscolar->nombre,
                    'fila_materia' => $pm->materia->nombre,
                    'fila_nota_num' => FormateadorDocumento::notaDosDigitos($calculo['definitiva']),
                    'fila_nota_letras' => FormateadorDocumento::notaEnLetras($calculo['definitiva']),
                    'fila_tipo_eval' => $tipoEval,
                    'fila_mes_ano' => $mesAno,
                    'fila_plantel_codigo' => $codigoPlantel,
                ];
            }
        }

        FormateadorDocumento::clonarSiExiste(
            $tp,
            'fila_grado',
            $filas,
            ['fila_periodo', 'fila_materia', 'fila_nota_num', 'fila_nota_letras', 'fila_tipo_eval', 'fila_mes_ano', 'fila_plantel_codigo'],
        );

        $ruta = "documentos/oficiales/{$documento->id}.docx";
        FormateadorDocumento::guardarEnDisco($tp, $ruta);

        return $ruta;
    }
}
