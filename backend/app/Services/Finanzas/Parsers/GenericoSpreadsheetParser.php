<?php

namespace App\Services\Finanzas\Parsers;

use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Models\Finanzas\CuentaBancaria;
use App\Support\ReferenciaBancaria;
use Illuminate\Validation\ValidationException;

/**
 * Parser para la plantilla genérica `.csv` / `.xlsx` (`fecha`, `referencia`,
 * `monto`, `descripcion?`, `banco_origen?`).
 */
class GenericoSpreadsheetParser implements EstadoCuentaParser
{
    /** @var array<string, list<string>> */
    private const ALIAS_COLUMNAS = [
        'fecha' => ['fecha', 'fecha pago', 'fecha movimiento'],
        'referencia' => ['referencia', 'ref', 'nro referencia'],
        'monto' => ['monto', 'credito', 'abono', 'importe'],
        'descripcion' => ['descripcion', 'concepto', 'detalle', 'observacion'],
        'banco_origen' => ['banco origen', 'banco', 'codigo banco'],
    ];

    public function __construct(private readonly LectorTablaBancaria $lector) {}

    public function parsear(string $rutaArchivo, string $extension, CuentaBancaria $cuenta): ResultadoParseoEstadoCuenta
    {
        $config = is_array($cuenta->parser_config) ? $cuenta->parser_config : [];
        $delimitador = isset($config['delimitador']) && is_string($config['delimitador']) ? $config['delimitador'] : null;
        $formatoFecha = isset($config['formato_fecha']) && is_string($config['formato_fecha']) ? $config['formato_fecha'] : null;
        $personalizados = isset($config['columnas']) && is_array($config['columnas']) ? $config['columnas'] : [];

        $filas = $this->lector->leerFilas($rutaArchivo, $extension, $delimitador);
        if ($filas === []) {
            throw ValidationException::withMessages(['archivo' => [__('finanzas.conciliacion_archivo_vacio')]]);
        }

        $indiceEncabezado = -1;
        $mapa = [];
        $etiquetas = [];

        foreach ($filas as $idx => $fila) {
            if ($this->filaVacia($fila['celdas'])) {
                continue;
            }

            [$mapa, $etiquetas] = $this->mapearCabeceras($fila['celdas'], $personalizados);
            $indiceEncabezado = $idx;
            break;
        }

        if ($indiceEncabezado === -1 || ! isset($mapa['fecha'], $mapa['referencia'], $mapa['monto'])) {
            throw ValidationException::withMessages(['archivo' => [__('finanzas.conciliacion_cabeceras_no_encontradas')]]);
        }

        $totalFilas = 0;
        $movimientos = [];
        $incidencias = [];

        foreach ($filas as $idx => $fila) {
            if ($idx <= $indiceEncabezado || $this->filaVacia($fila['celdas'])) {
                continue;
            }

            $celdas = $fila['celdas'];
            $totalFilas++;

            $montoCentavos = ParseadorValoresBancarios::parsearMontoVesCentavos($celdas[$mapa['monto']] ?? null);
            if ($montoCentavos === null) {
                $incidencias[] = ['fila' => $fila['numero'], 'motivo' => 'Monto inválido.'];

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

            $descripcion = isset($mapa['descripcion'])
                ? ParseadorValoresBancarios::textoCelda($celdas[$mapa['descripcion']] ?? null)
                : '';

            $bancoRaw = isset($mapa['banco_origen'])
                ? ParseadorValoresBancarios::textoCelda($celdas[$mapa['banco_origen']] ?? null)
                : '';
            $bancoCodigo = preg_match('/^\d{4}$/', $bancoRaw) === 1 ? $bancoRaw : null;

            $movimientos[] = new FilaMovimientoParseada(
                numeroFila: $fila['numero'],
                fechaMovimiento: $fecha,
                referencia: mb_substr($referencia, 0, 80),
                referenciaNormalizada: mb_substr($referenciaNorm, 0, 80),
                referenciaSecundaria: null,
                referenciaSecundariaNormalizada: null,
                bancoOrigenCodigo: $bancoCodigo,
                montoVesCentavos: $montoCentavos,
                descripcion: $descripcion !== '' ? mb_substr($descripcion, 0, 255) : null,
            );
        }

        $formato = strtolower(trim($extension, '.')) === 'xlsx'
            ? FormatoEstadoCuenta::GenericoXlsx->value
            : FormatoEstadoCuenta::GenericoCsv->value;

        return new ResultadoParseoEstadoCuenta(
            formatoUsado: $formato,
            columnasDetectadas: $etiquetas,
            totalFilas: $totalFilas,
            movimientos: $movimientos,
            incidencias: $incidencias,
        );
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
}
