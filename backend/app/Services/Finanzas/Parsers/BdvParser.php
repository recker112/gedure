<?php

namespace App\Services\Finanzas\Parsers;

use App\Models\Finanzas\CuentaBancaria;

/**
 * Parser tolerante para estados de cuenta de Banco de Venezuela (BDV 0102),
 * soportando PDF digital directo de BDVenlínea y hojas de cálculo
 * (`.xlsx`, `.xls`, `.csv`, `.txt`).
 */
class BdvParser implements EstadoCuentaParser
{
    private readonly BdvPdfParser $pdfParser;

    private readonly BdvTablaParser $tablaParser;

    public function __construct(
        LectorPdfBancario $lectorPdf,
        LectorTablaBancaria $lectorTabla,
    ) {
        $this->pdfParser = new BdvPdfParser($lectorPdf);
        $this->tablaParser = new BdvTablaParser($lectorTabla);
    }

    public function parsear(string $rutaArchivo, string $extension, CuentaBancaria $cuenta): ResultadoParseoEstadoCuenta
    {
        $ext = strtolower(trim($extension, '.'));
        if ($ext === 'pdf' || $this->esArchivoPdf($rutaArchivo)) {
            return $this->pdfParser->parsear($rutaArchivo, $cuenta);
        }

        return $this->tablaParser->parsear($rutaArchivo, $ext, $cuenta);
    }

    /**
     * Extrae el código Sudeban del banco origen sin confundir cédulas (`V12345678`)
     * con referencias bancarias secundarias.
     */
    public static function extraerBancoOrigen(string $descripcion, string $codigoCuenta): ?string
    {
        if ($descripcion === '') {
            return null;
        }

        if (preg_match('/\bOTROS\s+BANCOS\s+(01\d{2})\b/i', $descripcion, $match) === 1) {
            return $match[1];
        }

        if (preg_match('/\bOTROS\s+BANCOS\b/i', $descripcion) === 0 && preg_match('/\bBDV\b/i', $descripcion) === 1) {
            return $codigoCuenta;
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $config
     * @return list<string>
     */
    public static function resolverCodigosCredito(array $config): array
    {
        if (! isset($config['codigos_credito']) || ! is_array($config['codigos_credito']) || $config['codigos_credito'] === []) {
            return ['NC'];
        }

        return array_values(array_filter(array_map(
            fn ($c) => is_scalar($c) ? strtoupper(trim((string) $c)) : '',
            $config['codigos_credito'],
        )));
    }

    private function esArchivoPdf(string $ruta): bool
    {
        $inicio = @file_get_contents($ruta, false, null, 0, 5);

        return is_string($inicio) && str_starts_with($inicio, '%PDF-');
    }
}
