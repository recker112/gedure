<?php

namespace App\Services\Documentos\Oficiales;

use App\Models\Documentos\ConfiguracionPlantel;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use PhpOffice\PhpWord\TemplateProcessor;
use RuntimeException;

/**
 * Utilidades de formateo en español venezolano y relleno seguro de
 * `PhpWord\TemplateProcessor` para los generadores de documentos oficiales.
 */
final class FormateadorDocumento
{
    private const MESES = [
        1 => 'enero',
        2 => 'febrero',
        3 => 'marzo',
        4 => 'abril',
        5 => 'mayo',
        6 => 'junio',
        7 => 'julio',
        8 => 'agosto',
        9 => 'septiembre',
        10 => 'octubre',
        11 => 'noviembre',
        12 => 'diciembre',
    ];

    private const NOTAS_LETRAS = [
        1 => 'UNO',
        2 => 'DOS',
        3 => 'TRES',
        4 => 'CUATRO',
        5 => 'CINCO',
        6 => 'SEIS',
        7 => 'SIETE',
        8 => 'OCHO',
        9 => 'NUEVE',
        10 => 'DIEZ',
        11 => 'ONCE',
        12 => 'DOCE',
        13 => 'TRECE',
        14 => 'CATORCE',
        15 => 'QUINCE',
        16 => 'DIECISÉIS',
        17 => 'DIECISIETE',
        18 => 'DIECIOCHO',
        19 => 'DIECINUEVE',
        20 => 'VEINTE',
    ];

    public static function notaEnLetras(?int $nota): string
    {
        if ($nota === null) {
            return '';
        }

        return self::NOTAS_LETRAS[$nota] ?? (string) $nota;
    }

    public static function notaDosDigitos(?int $nota): string
    {
        if ($nota === null) {
            return '—';
        }

        return str_pad((string) $nota, 2, '0', STR_PAD_LEFT);
    }

    public static function fechaCorta(?CarbonInterface $fecha): string
    {
        return $fecha ? $fecha->format('d/m/Y') : '';
    }

    public static function fechaLarga(CarbonInterface $fecha): string
    {
        $mes = self::MESES[(int) $fecha->format('n')] ?? $fecha->format('m');

        return "{$fecha->format('d')} de {$mes} de {$fecha->format('Y')}";
    }

    public static function mesAno(CarbonInterface $fecha): string
    {
        $mes = mb_strtoupper(self::MESES[(int) $fecha->format('n')] ?? $fecha->format('m'));

        return "{$mes} {$fecha->format('Y')}";
    }

    public static function ahoraEscolar(): Carbon
    {
        return Carbon::now((string) config('app.school_timezone', 'America/Caracas'));
    }

    /** @return array<string, string> */
    public static function variablesPlantel(ConfiguracionPlantel $plantel, ?CarbonInterface $fecha = null): array
    {
        $fecha ??= self::ahoraEscolar();
        $mes = self::MESES[(int) $fecha->format('n')] ?? '';

        return [
            'plantel_nombre' => (string) $plantel->nombre,
            'plantel_nombre_corto' => (string) $plantel->nombre_corto,
            'plantel_codigo_dea' => (string) ($plantel->codigo_dea ?? ''),
            'plantel_rif' => (string) ($plantel->rif ?? ''),
            'plantel_dependencia' => (string) ($plantel->dependencia ?? ''),
            'plantel_entidad' => (string) ($plantel->entidad_federal ?? ''),
            'plantel_municipio' => (string) ($plantel->municipio ?? ''),
            'plantel_parroquia' => (string) ($plantel->parroquia ?? ''),
            'plantel_ciudad' => (string) ($plantel->ciudad ?? ''),
            'plantel_zona_educativa' => (string) ($plantel->zona_educativa ?? ''),
            'plantel_direccion' => (string) ($plantel->direccion ?? ''),
            'plantel_telefono' => (string) ($plantel->telefono ?? ''),
            'plantel_correo' => (string) ($plantel->correo ?? ''),
            'director_nombre' => (string) ($plantel->director_nombre ?? ''),
            'director_cedula' => (string) ($plantel->director_cedula ?? ''),
            'coordinador_nombre' => (string) ($plantel->coordinador_evaluacion_nombre ?? ''),
            'coordinador_cedula' => (string) ($plantel->coordinador_evaluacion_cedula ?? ''),
            'fecha_emision' => self::fechaCorta($fecha),
            'fecha_emision_larga' => self::fechaLarga($fecha),
            'mes_emision' => ucfirst($mes),
            'ano_emision' => $fecha->format('Y'),
        ];
    }

    /**
     * Aplica valores escalares al `TemplateProcessor`. PhpWord ignora
     * silenciosamente las claves que no existan en el `.docx`.
     *
     * @param  array<string, string|int|null>  $valores
     */
    public static function aplicarValores(TemplateProcessor $tp, array $valores): void
    {
        foreach ($valores as $clave => $valor) {
            $tp->setValue($clave, (string) ($valor ?? ''));
        }
    }

    /**
     * Clona una fila de tabla solo si el marcador ancla existe en la plantilla.
     * Si `$filas` está vacío, deja la fila limpia sin lanzar error.
     *
     * @param  list<array<string, string|int>>  $filas
     * @param  list<string>  $clavesVacias
     */
    public static function clonarSiExiste(
        TemplateProcessor $tp,
        string $ancla,
        array $filas,
        array $clavesVacias = [],
    ): void {
        $vars = $tp->getVariables();
        if (! in_array($ancla, $vars, true)) {
            return;
        }

        if ($filas === []) {
            $vacia = [$ancla => ''];
            foreach ($clavesVacias as $k) {
                $vacia[$k] = '';
            }
            self::aplicarValores($tp, $vacia);

            return;
        }

        $tp->cloneRowAndSetValues($ancla, $filas);
    }

    /** Guarda el documento procesado en el disco privado `local`. */
    public static function guardarEnDisco(TemplateProcessor $tp, string $rutaLocal): void
    {
        $tmp = tempnam(sys_get_temp_dir(), 'gedure_docx_');
        if ($tmp === false) {
            throw new RuntimeException('No se pudo crear archivo temporal .docx.');
        }

        try {
            $tp->saveAs($tmp);
            $bytes = file_get_contents($tmp);
            if ($bytes === false || $bytes === '') {
                throw new RuntimeException('No se pudo leer el archivo .docx generado.');
            }
            Storage::disk('local')->put($rutaLocal, $bytes);
        } finally {
            @unlink($tmp);
        }
    }
}
