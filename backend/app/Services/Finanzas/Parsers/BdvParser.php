<?php

namespace App\Services\Finanzas\Parsers;

use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Models\Finanzas\CuentaBancaria;
use App\Support\ReferenciaBancaria;
use Illuminate\Validation\ValidationException;

/**
 * Parser tolerante para estados de cuenta de Banco de Venezuela (BDV 0102),
 * soportando PDF digital directo de BDVenlínea y hojas de cálculo
 * (`.xlsx`, `.xls`, `.csv`, `.txt`).
 */
class BdvParser implements EstadoCuentaParser
{
    /** @var array<string, list<string>> */
    private const ALIAS_COLUMNAS = [
        'fecha' => ['fecha', 'fecha valor', 'fecha operacion', 'fecha mov', 'fecha movimiento'],
        'referencia' => ['referencia', 'ref', 'nro referencia', 'numero referencia', 'comprobante'],
        'codigo' => ['mov', 'movimiento', 'codigo', 'cod', 'tipo', 'tipo movimiento'],
        'concepto' => ['descripcion', 'concepto', 'detalle', 'glosa', 'motivo'],
        'credito' => ['credito', 'creditos', 'abono', 'abonos', 'haber', 'ingreso', 'monto'],
        'debito' => ['debito', 'debitos', 'cargo', 'cargos', 'debe', 'egreso'],
    ];

    private const PATRON_FILA_PDF = '/^(?P<ref>\d{4,30})\s+(?P<desc>.+?)\s+(?P<fecha>\d{2}[\/\-]\d{2}[\/\-]\d{2,4})\s+(?P<mov>[A-Z]{2,4})\s+(?P<deb>-?[\d\.]+,\d{2}|-?[\d,]+\.\d{2})\s+(?P<cred>-?[\d\.]+,\d{2}|-?[\d,]+\.\d{2})(?:\s+(?P<saldo>-?[\d\.]+,\d{2}|-?[\d,]+\.\d{2}))?$/u';

    public function __construct(
        private readonly LectorPdfBancario $lectorPdf,
        private readonly LectorTablaBancaria $lectorTabla,
    ) {}

    public function parsear(string $rutaArchivo, string $extension, CuentaBancaria $cuenta): ResultadoParseoEstadoCuenta
    {
        $ext = strtolower(trim($extension, '.'));
        if ($ext === 'pdf' || $this->esArchivoPdf($rutaArchivo)) {
            return $this->parsearPdf($rutaArchivo, $cuenta);
        }

        return $this->parsearTabla($rutaArchivo, $ext, $cuenta);
    }

    private function parsearPdf(string $rutaArchivo, CuentaBancaria $cuenta): ResultadoParseoEstadoCuenta
    {
        $config = is_array($cuenta->parser_config) ? $cuenta->parser_config : [];
        $formatoFecha = isset($config['formato_fecha']) && is_string($config['formato_fecha']) ? $config['formato_fecha'] : null;
        $codigosCredito = $this->resolverCodigosCredito($config);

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
                $bancoOrigen = $this->extraerBancoOrigen($descripcion, $cuenta->banco_codigo);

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
                $bancoOrigen = $prev->bancoOrigenCodigo ?? $this->extraerBancoOrigen($descUnida, $cuenta->banco_codigo);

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

    private function parsearTabla(string $rutaArchivo, string $extension, CuentaBancaria $cuenta): ResultadoParseoEstadoCuenta
    {
        $config = is_array($cuenta->parser_config) ? $cuenta->parser_config : [];
        $delimitador = isset($config['delimitador']) && is_string($config['delimitador']) ? $config['delimitador'] : null;
        $formatoFecha = isset($config['formato_fecha']) && is_string($config['formato_fecha']) ? $config['formato_fecha'] : null;
        $filaEncabezadoForzada = isset($config['fila_encabezado']) && is_numeric($config['fila_encabezado'])
            ? (int) $config['fila_encabezado']
            : null;
        $codigosCredito = $this->resolverCodigosCredito($config);
        $aliasPersonalizados = isset($config['columnas']) && is_array($config['columnas']) ? $config['columnas'] : [];

        $filas = $this->lectorTabla->leerFilas($rutaArchivo, $extension, $delimitador);
        if ($filas === []) {
            throw ValidationException::withMessages(['archivo' => [__('finanzas.conciliacion_archivo_vacio')]]);
        }

        [$indiceEncabezado, $mapa, $etiquetas] = $this->localizarEncabezado($filas, $filaEncabezadoForzada, $aliasPersonalizados);
        if ($mapa === null || ! isset($mapa['fecha'], $mapa['referencia'], $mapa['credito'])) {
            throw ValidationException::withMessages(['archivo' => [__('finanzas.conciliacion_cabeceras_no_encontradas')]]);
        }

        $totalFilas = 0;
        $movimientos = [];
        $incidencias = [];

        foreach ($filas as $idx => $fila) {
            if ($idx <= $indiceEncabezado) {
                continue;
            }

            $celdas = $fila['celdas'];
            if ($this->filaVacia($celdas) || $this->esFilaResumen($celdas)) {
                continue;
            }

            $totalFilas++;

            if (isset($mapa['codigo'])) {
                $codigo = strtoupper(ParseadorValoresBancarios::textoCelda($celdas[$mapa['codigo']] ?? null));
                if ($codigo !== '' && ! in_array($codigo, $codigosCredito, true)) {
                    continue;
                }
            }

            $montoCentavos = ParseadorValoresBancarios::parsearMontoVesCentavos($celdas[$mapa['credito']] ?? null);
            if ($montoCentavos === null) {
                $rawCredito = ParseadorValoresBancarios::textoCelda($celdas[$mapa['credito']] ?? null);
                if ($rawCredito !== '') {
                    $incidencias[] = ['fila' => $fila['numero'], 'motivo' => "Monto de crédito inválido: «{$rawCredito}»."];
                }

                continue;
            }

            if ($montoCentavos <= 0) {
                continue;
            }

            $fecha = ParseadorValoresBancarios::parsearFecha($celdas[$mapa['fecha']] ?? null, $formatoFecha);
            if ($fecha === null) {
                $incidencias[] = ['fila' => $fila['numero'], 'motivo' => 'Fecha inválida o vacía.'];

                continue;
            }

            $referencia = ParseadorValoresBancarios::textoCelda($celdas[$mapa['referencia']] ?? null);
            $referenciaNorm = ReferenciaBancaria::normalizar($referencia);
            if ($referenciaNorm === '') {
                $incidencias[] = ['fila' => $fila['numero'], 'motivo' => 'Referencia vacía o inválida.'];

                continue;
            }

            $descripcion = isset($mapa['concepto'])
                ? ParseadorValoresBancarios::textoCelda($celdas[$mapa['concepto']] ?? null)
                : '';

            $bancoOrigen = $this->extraerBancoOrigen($descripcion, $cuenta->banco_codigo);

            $movimientos[] = new FilaMovimientoParseada(
                numeroFila: $fila['numero'],
                fechaMovimiento: $fecha,
                referencia: mb_substr($referencia, 0, 80),
                referenciaNormalizada: mb_substr($referenciaNorm, 0, 80),
                referenciaSecundaria: null,
                referenciaSecundariaNormalizada: null,
                bancoOrigenCodigo: $bancoOrigen,
                montoVesCentavos: $montoCentavos,
                descripcion: $descripcion !== '' ? mb_substr($descripcion, 0, 255) : null,
            );
        }

        return new ResultadoParseoEstadoCuenta(
            formatoUsado: FormatoEstadoCuenta::Bdv->value,
            columnasDetectadas: $etiquetas,
            totalFilas: $totalFilas,
            movimientos: $movimientos,
            incidencias: $incidencias,
        );
    }

    /**
     * Extrae el código Sudeban del banco origen sin confundir cédulas (`V12345678`)
     * con referencias bancarias secundarias.
     */
    private function extraerBancoOrigen(string $descripcion, string $codigoCuenta): ?string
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

    private function esArchivoPdf(string $ruta): bool
    {
        $inicio = @file_get_contents($ruta, false, null, 0, 5);

        return is_string($inicio) && str_starts_with($inicio, '%PDF-');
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

    /**
     * @param  list<array{numero: int, celdas: list<mixed>}>  $filas
     * @param  array<string, mixed>  $personalizados
     * @return array{0: int, 1: ?array<string, int>, 2: array<string, string>}
     */
    private function localizarEncabezado(array $filas, ?int $filaForzada, array $personalizados): array
    {
        $evaluadas = 0;

        foreach ($filas as $idx => $fila) {
            if ($filaForzada !== null && $fila['numero'] !== $filaForzada) {
                continue;
            }

            if ($this->filaVacia($fila['celdas'])) {
                continue;
            }

            [$mapa, $etiquetas] = $this->mapearCabeceras($fila['celdas'], $personalizados);
            if (isset($mapa['fecha'], $mapa['referencia'], $mapa['credito'])) {
                return [$idx, $mapa, $etiquetas];
            }

            if ($filaForzada !== null) {
                return [$idx, $mapa, $etiquetas];
            }

            $evaluadas++;
            if ($evaluadas >= 30) {
                break;
            }
        }

        return [-1, null, []];
    }

    /**
     * @param  list<mixed>  $celdas
     * @param  array<string, mixed>  $personalizados
     * @return array{0: array<string, int>, 1: array<string, string>}
     */
    private function mapearCabeceras(array $celdas, array $personalizados): array
    {
        $mapa = [];
        $etiquetas = [];

        foreach ($personalizados as $clave => $override) {
            if (! isset(self::ALIAS_COLUMNAS[$clave])) {
                continue;
            }
            if (is_int($override) && array_key_exists($override, $celdas)) {
                $mapa[$clave] = $override;
                $etiquetas[$clave] = ParseadorValoresBancarios::textoCelda($celdas[$override]);
            }
        }

        foreach ($celdas as $indice => $valor) {
            $raw = ParseadorValoresBancarios::textoCelda($valor);
            $norm = ParseadorValoresBancarios::normalizarCabecera($raw);
            if ($norm === '') {
                continue;
            }

            foreach (self::ALIAS_COLUMNAS as $clave => $aliases) {
                if (isset($mapa[$clave])) {
                    continue;
                }

                $override = $personalizados[$clave] ?? null;
                $candidatos = is_string($override) && trim($override) !== ''
                    ? [ParseadorValoresBancarios::normalizarCabecera($override), ...$aliases]
                    : $aliases;

                if (in_array($norm, $candidatos, true)) {
                    $mapa[$clave] = $indice;
                    $etiquetas[$clave] = $raw;
                    break;
                }
            }
        }

        return [$mapa, $etiquetas];
    }

    /**
     * @param  array<string, mixed>  $config
     * @return list<string>
     */
    private function resolverCodigosCredito(array $config): array
    {
        if (! isset($config['codigos_credito']) || ! is_array($config['codigos_credito']) || $config['codigos_credito'] === []) {
            return ['NC'];
        }

        return array_values(array_filter(array_map(
            fn ($c) => is_scalar($c) ? strtoupper(trim((string) $c)) : '',
            $config['codigos_credito'],
        )));
    }

    /** @param list<mixed> $celdas */
    private function filaVacia(array $celdas): bool
    {
        foreach ($celdas as $valor) {
            if (ParseadorValoresBancarios::textoCelda($valor) !== '') {
                return false;
            }
        }

        return true;
    }

    /** @param list<mixed> $celdas */
    private function esFilaResumen(array $celdas): bool
    {
        $unida = ParseadorValoresBancarios::normalizarCabecera(implode(' ', array_map(
            fn ($v) => ParseadorValoresBancarios::textoCelda($v),
            array_slice($celdas, 0, 5),
        )));

        return preg_match('/^(totales?|saldo (inicial|final|anterior))\b/', $unida) === 1;
    }
}
