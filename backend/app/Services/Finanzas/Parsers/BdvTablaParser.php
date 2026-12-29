<?php

namespace App\Services\Finanzas\Parsers;

use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Models\Finanzas\CuentaBancaria;
use App\Support\ReferenciaBancaria;
use Illuminate\Validation\ValidationException;

/**
 * Parser de estados de cuenta tabulares (`.xlsx`, `.xls`, `.csv`, `.txt`)
 * de Banco de Venezuela (BDV 0102).
 */
class BdvTablaParser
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

    public function __construct(
        private readonly LectorTablaBancaria $lectorTabla,
    ) {}

    public function parsear(string $rutaArchivo, string $extension, CuentaBancaria $cuenta): ResultadoParseoEstadoCuenta
    {
        $config = is_array($cuenta->parser_config) ? $cuenta->parser_config : [];
        $delimitador = isset($config['delimitador']) && is_string($config['delimitador']) ? $config['delimitador'] : null;
        $formatoFecha = isset($config['formato_fecha']) && is_string($config['formato_fecha']) ? $config['formato_fecha'] : null;
        $filaEncabezadoForzada = isset($config['fila_encabezado']) && is_numeric($config['fila_encabezado'])
            ? (int) $config['fila_encabezado']
            : null;
        $codigosCredito = BdvParser::resolverCodigosCredito($config);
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

            $bancoOrigen = BdvParser::extraerBancoOrigen($descripcion, $cuenta->banco_codigo);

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
