<?php

namespace App\Services\Documentos\Oficiales;

use App\Models\Academico\Inscripcion;
use App\Models\Documentos\ConfiguracionPlantel;
use App\Models\Documentos\DocumentoEmitido;
use App\Models\Documentos\PlantillaDocumento;
use Illuminate\Support\Carbon;
use PhpOffice\PhpWord\TemplateProcessor;

/**
 * Rellena la plantilla `.docx` de Constancia de Estudios / Inscripción
 * (docs/fases/fase-4-documentos.md §5.1 y §5.3).
 */
class ConstanciaEstudiosGenerator
{
    public function generar(
        DocumentoEmitido $documento,
        Inscripcion $inscripcion,
        PlantillaDocumento $plantilla,
        ?string $destinatario = null,
        ?string $motivo = null,
        ?string $fechaEmision = null,
    ): string {
        $inscripcion->loadMissing([
            'estudiante',
            'periodoEscolar',
            'seccion.grado.planEstudio',
        ]);

        $plantel = ConfiguracionPlantel::actual();
        $tz = (string) config('app.school_timezone', 'America/Caracas');
        $fecha = ($fechaEmision !== null && trim($fechaEmision) !== '')
            ? Carbon::parse($fechaEmision, $tz)
            : FormateadorDocumento::ahoraEscolar();

        $est = $inscripcion->estudiante;
        $tp = new TemplateProcessor($plantilla->rutaVigenteAbsoluta());

        FormateadorDocumento::aplicarValores($tp, array_merge(FormateadorDocumento::variablesPlantel($plantel, $fecha), [
            'est_cedula' => $est->cedula,
            'est_nacionalidad' => (string) ($est->nacionalidad?->value ?? 'V'),
            'est_apellidos' => $est->apellidos,
            'est_nombres' => $est->nombres,
            'est_nombre_completo' => $est->nombreCompleto(),
            'est_fecha_nacimiento' => FormateadorDocumento::fechaCorta($est->fecha_nacimiento),
            'grado_nombre' => $inscripcion->seccion->grado->nombre,
            'seccion_nombre' => $inscripcion->seccion->letra,
            'plan_nombre' => $inscripcion->seccion->grado->planEstudio->nombre,
            'periodo_nombre' => $inscripcion->periodoEscolar->nombre,
            'destinatario' => ($destinatario !== null && trim($destinatario) !== '') ? trim($destinatario) : 'A quien pueda interesar',
            'motivo' => ($motivo !== null && trim($motivo) !== '') ? trim($motivo) : 'para los fines que estime convenientes',
        ]));

        $ruta = "documentos/oficiales/{$documento->id}.docx";
        FormateadorDocumento::guardarEnDisco($tp, $ruta);

        return $ruta;
    }
}
