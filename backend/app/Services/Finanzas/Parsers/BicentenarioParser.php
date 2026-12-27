<?php

namespace App\Services\Finanzas\Parsers;

use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Models\Finanzas\CuentaBancaria;
use App\Support\ReferenciaBancaria;
use Illuminate\Validation\ValidationException;

/**
 * Parser tolerante para estados de cuenta de Banco Bicentenario
 * (`.xlsx`, `.csv` y `.xls` en tabla HTML exportada por la banca en línea).
 * docs/fases/fase-6-pagos.md §4.2
 */
class BicentenarioParser implements EstadoCuentaParser
{
    /** @var array<string, list<string>> */
    private const ALIAS_COLUMNAS = [
        'fecha' => ['fecha', 'fecha valor', 'fecha operacion', 'fecha mov', 'fecha movimiento'],
        'referencia' => ['referencia', 'ref', 'nro referencia', 'numero referencia', 'comprobante'],
        'codigo' => ['codigo', 'cod', 'tipo', 'tipo movimiento'],
        'concepto' => ['concepto', 'descripcion', 'detalle', 'glosa', 'motivo'],
        'credito' => ['credito', 'creditos', 'abono', 'abonos', 'haber', 'ingreso', 'monto'],
        'debito' => ['debito', 'debitos', 'cargo', 'cargos', 'debe', 'egreso'],
    ];

    public function __construct(private readonly LectorTablaBancaria $lector) {}

    public function parsear(string $rutaArchivo, string $extension, CuentaBancaria $cuenta): ResultadoParseoEstadoCuenta
    {
        $config = is_array($cuenta->parser_config) ? $cuenta->parser_config : [];
        $delimitador = isset($config['delimitador']) && is_string($config['delimitador']) ? $config['delimitador'] : null;
        $formatoFecha = isset($config['formato_fecha']) && is_string($config['formato_fecha']) ? $config['formato_fecha'] : null;
        $filaEncabezadoForzada = isset($config['fila_encabezado']) && is_numeric($config['fila_encabezado'])
            ? (int) $config['fila_encabezado']
            : null;
        $codigosCredito = $this->resolverCodigosCredito($config);
        $aliasPersonalizados = isset($config['columnas']) && is_array($config['columnas']) ? $config['columnas'] : [];

        $filas = $this->lector->leerFilas($rutaArchivo, $extension, $delimitador);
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

            $concepto = isset($mapa['concepto'])
                ? ParseadorValoresBancarios::textoCelda($celdas[$mapa['concepto']] ?? null)
                : '';

            [$bancoOrigen, $refSecundaria] = $this->extraerMetadatosConcepto($concepto, $cuenta->banco_codigo);
            $refSecNorm = $refSecundaria !== null ? ReferenciaBancaria::normalizar($refSecundaria) : null;

            $movimientos[] = new FilaMovimientoParseada(
                numeroFila: $fila['numero'],
                fechaMovimiento: $fecha,
                referencia: mb_substr($referencia, 0, 80),
                referenciaNormalizada: mb_substr($referenciaNorm, 0, 80),
                referenciaSecundaria: $refSecundaria !== null ? mb_substr($refSecundaria, 0, 80) : null,
                referenciaSecundariaNormalizada: ($refSecNorm !== null && $refSecNorm !== '') ? mb_substr($refSecNorm, 0, 80) : null,
                bancoOrigenCodigo: $bancoOrigen,
                montoVesCentavos: $montoCentavos,
                descripcion: $concepto !== '' ? mb_substr($concepto, 0, 255) : null,
            );
        }

        return new ResultadoParseoEstadoCuenta(
            formatoUsado: FormatoEstadoCuenta::Bicentenario->value,
            columnasDetectadas: $etiquetas,
            totalFilas: $totalFilas,
            movimientos: $movimientos,
            incidencias: $incidencias,
        );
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
     * Extrae de forma tolerante código Sudeban y referencia del banco emisor
     * desde `Concepto` (ej. `Cr.Inm. 0108 283745859` o `TRANSFERENCIA A TERCEROS`).
     *
     * @return array{0: ?string, 1: ?string}
     */
    private function extraerMetadatosConcepto(string $concepto, string $codigoCuenta): array
    {
        if ($concepto === '') {
            return [null, null];
        }

        if (preg_match('/\b(01\d{2})\b[\s\-\/]+([A-Za-z0-9]{4,40})/', $concepto, $match) === 1) {
            return [$match[1], $match[2]];
        }

        if (preg_match('/\btransf(?:erencia)?\s+a\s+terceros\b/i', $concepto) === 1) {
            return [$codigoCuenta, null];
        }

        return [null, null];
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
