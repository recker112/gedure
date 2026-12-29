<?php

namespace App\Services\Finanzas\Parsers;

use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Models\Finanzas\CuentaBancaria;
use App\Support\ReferenciaBancaria;
use Illuminate\Validation\ValidationException;

/**
 * Parser de estados de cuenta PDF digitales de Banco de Venezuela (BDVenlínea).
 */
class BdvPdfParser
{
    private const PATRON_FILA_PDF = '/^(?P<ref>\d{4,30})\s+(?P<desc>.+?)\s+(?P<fecha>\d{2}[\/\-]\d{2}[\/\-]\d{2,4})\s+(?P<mov>[A-Z]{2,4})\s+(?P<deb>-?[\d\.]+,\d{2}|-?[\d,]+\.\d{2})\s+(?P<cred>-?[\d\.]+,\d{2}|-?[\d,]+\.\d{2})(?:\s+(?P<saldo>-?[\d\.]+,\d{2}|-?[\d,]+\.\d{2}))?$/u';

    public function __construct(
        private readonly LectorPdfBancario $lectorPdf,
    ) {}

    public function parsear(string $rutaArchivo, CuentaBancaria $cuenta): ResultadoParseoEstadoCuenta
    {
        $config = is_array($cuenta->parser_config) ? $cuenta->parser_config : [];
        $formatoFecha = isset($config['formato_fecha']) && is_string($config['formato_fecha']) ? $config['formato_fecha'] : null;
        $codigosCredito = BdvParser::resolverCodigosCredito($config);

        $lineas = $this->lectorPdf->leerLineas($rutaArchivo);
        if ($lineas === []) {
            throw ValidationException::withMessages(['archivo' => [__('finanzas.conciliacion_archivo_vacio')]]);
        }

        $tieneCabecera = false;
        $totalFilas = 0;
        $movimientos = [];
        $incidencias = [];
        $ultimoIndiceMov = null;
        $ultimaPaginaMov = null;
        $esUltimoMovimientoCredito = false;

        foreach ($lineas as $linea) {
            $texto = $linea['texto'];
            $pagina = $linea['pagina'];

            if ($this->esCabeceraPdf($texto)) {
                $tieneCabecera = true;
                $ultimoIndiceMov = null;
                $esUltimoMovimientoCredito = false;

                continue;
            }

            if ($this->esPiePaginaOSaldoPdf($texto)) {
                $ultimoIndiceMov = null;
                $esUltimoMovimientoCredito = false;

                continue;
            }

            if (preg_match(self::PATRON_FILA_PDF, $texto, $match) === 1) {
                $totalFilas++;
                $codigoMov = strtoupper(trim($match['mov']));
                $esCredito = in_array($codigoMov, $codigosCredito, true);

                if (! $esCredito) {
                    $ultimoIndiceMov = null;
                    $esUltimoMovimientoCredito = false;

                    continue;
                }

                $montoCentavos = ParseadorValoresBancarios::parsearMontoVesCentavos($match['cred']);
                if ($montoCentavos === null) {
                    $incidencias[] = ['fila' => $linea['numero'], 'motivo' => "Monto de crédito inválido: «{$match['cred']}»."];
                    $ultimoIndiceMov = null;
                    $esUltimoMovimientoCredito = false;

                    continue;
                }

                if ($montoCentavos <= 0) {
                    $ultimoIndiceMov = null;
                    $esUltimoMovimientoCredito = false;

                    continue;
                }

                $fecha = ParseadorValoresBancarios::parsearFecha($match['fecha'], $formatoFecha);
                if ($fecha === null) {
                    $incidencias[] = ['fila' => $linea['numero'], 'motivo' => 'Fecha inválida o vacía.'];
                    $ultimoIndiceMov = null;
                    $esUltimoMovimientoCredito = false;

                    continue;
                }

                $referencia = trim($match['ref']);
                $referenciaNorm = ReferenciaBancaria::normalizar($referencia);
                if ($referenciaNorm === '') {
                    $incidencias[] = ['fila' => $linea['numero'], 'motivo' => 'Referencia vacía o inválida.'];
                    $ultimoIndiceMov = null;
                    $esUltimoMovimientoCredito = false;

                    continue;
                }

                $descripcion = trim($match['desc']);
                $bancoOrigen = BdvParser::extraerBancoOrigen($descripcion, $cuenta->banco_codigo);

                $movimientos[] = new FilaMovimientoParseada(
                    numeroFila: $linea['numero'],
                    fechaMovimiento: $fecha,
                    referencia: mb_substr($referencia, 0, 80),
                    referenciaNormalizada: mb_substr($referenciaNorm, 0, 80),
                    referenciaSecundaria: null,
                    referenciaSecundariaNormalizada: null,
                    bancoOrigenCodigo: $bancoOrigen,
                    montoVesCentavos: $montoCentavos,
                    descripcion: $descripcion !== '' ? mb_substr($descripcion, 0, 255) : null,
                );

                $ultimoIndiceMov = count($movimientos) - 1;
                $ultimaPaginaMov = $pagina;
                $esUltimoMovimientoCredito = true;

                continue;
            }

            if ($this->esSaldoInicialOFooterMovimiento($texto)) {
                $ultimoIndiceMov = null;
                $esUltimoMovimientoCredito = false;

                continue;
            }

            // Continuación de la descripción en la misma página (sin fecha ni montos).
            if ($esUltimoMovimientoCredito && $ultimoIndiceMov !== null && $ultimaPaginaMov === $pagina && ! $this->pareceFilaNoParseada($texto)) {
                $prev = $movimientos[$ultimoIndiceMov];
                $descUnida = mb_substr(trim(($prev->descripcion ?? '').' '.$texto), 0, 255);
                $bancoOrigen = $prev->bancoOrigenCodigo ?? BdvParser::extraerBancoOrigen($descUnida, $cuenta->banco_codigo);

                $movimientos[$ultimoIndiceMov] = new FilaMovimientoParseada(
                    numeroFila: $prev->numeroFila,
                    fechaMovimiento: $prev->fechaMovimiento,
                    referencia: $prev->referencia,
                    referenciaNormalizada: $prev->referenciaNormalizada,
                    referenciaSecundaria: null,
                    referenciaSecundariaNormalizada: null,
                    bancoOrigenCodigo: $bancoOrigen,
                    montoVesCentavos: $prev->montoVesCentavos,
                    descripcion: $descUnida !== '' ? $descUnida : null,
                );

                continue;
            }

            $ultimoIndiceMov = null;
            $esUltimoMovimientoCredito = false;
        }

        if (! $tieneCabecera && $movimientos === []) {
            throw ValidationException::withMessages(['archivo' => [__('finanzas.conciliacion_cabeceras_no_encontradas')]]);
        }

        return new ResultadoParseoEstadoCuenta(
            formatoUsado: FormatoEstadoCuenta::Bdv->value,
            columnasDetectadas: [
                'referencia' => 'Referencia',
                'concepto' => 'Descripción',
                'fecha' => 'Fecha',
                'codigo' => 'Mov',
                'debito' => 'Débito',
                'credito' => 'Crédito',
            ],
            totalFilas: $totalFilas,
            movimientos: $movimientos,
            incidencias: $incidencias,
        );
    }

    private function esCabeceraPdf(string $texto): bool
    {
        $norm = ParseadorValoresBancarios::normalizarCabecera($texto);

        return str_contains($norm, 'referencia')
            && str_contains($norm, 'fecha')
            && (str_contains($norm, 'credito') || str_contains($norm, 'debito') || str_contains($norm, 'mov'));
    }

    private function esPiePaginaOSaldoPdf(string $texto): bool
    {
        $norm = ParseadorValoresBancarios::normalizarCabecera($texto);

        if (str_contains($norm, 'banco de venezuela') && str_contains($norm, 'rif')) {
            return true;
        }

        if (preg_match('/^pagina\s*:?\s*\d*/', $norm) === 1) {
            return true;
        }

        return preg_match('/^(totales?|saldo (inicial|final|anterior))\b/', $norm) === 1;
    }

    private function esSaldoInicialOFooterMovimiento(string $texto): bool
    {
        return preg_match('/\bSALDO\s+(INICIAL|FINAL|ANTERIOR)\b/i', $texto) === 1;
    }

    private function pareceFilaNoParseada(string $texto): bool
    {
        return preg_match('/\d{2}[\/\-]\d{2}[\/\-]\d{2,4}/', $texto) === 1
            && preg_match('/-?[\d\.]+,\d{2}|-?[\d,]+\.\d{2}/', $texto) === 1;
    }
}
