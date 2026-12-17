<?php

namespace App\Services\Usuarios\Importacion;

use App\Enums\Usuarios\TipoImportacion;
use App\Services\Usuarios\PlantillaImportacion;
use OpenSpout\Reader\CSV\Options as CsvReaderOptions;
use OpenSpout\Reader\CSV\Reader as CsvReader;
use OpenSpout\Reader\XLSX\Reader as XlsxReader;

/**
 * Lectura en streaming (OpenSpout) de archivos `.xlsx` y `.csv` subidos para
 * importación: valida cabeceras obligatorias, descarta filas vacías o de
 * ejemplo y aplica el tope máximo de filas (docs/fases/fase-1-usuarios.md §4.7).
 */
class LectorArchivoImportacion
{
    public function __construct(private readonly PlantillaImportacion $plantilla) {}

    /**
     * @return array{
     *   filas: list<array{numero: int, datos: array<string, mixed>}>,
     *   desconocidas: list<string>,
     *   error: ?string
     * }
     */
    public function leer(string $ruta, TipoImportacion $tipo, int $maxFilas): array
    {
        $ext = strtolower(pathinfo($ruta, PATHINFO_EXTENSION));
        $reader = $ext === 'csv'
            ? new CsvReader(new CsvReaderOptions(FIELD_DELIMITER: $this->detectarDelimitadorCsv($ruta)))
            : new XlsxReader;

        $reader->open($ruta);

        try {
            $hoja = $this->seleccionarHoja($reader);
            if ($hoja === null) {
                return ['filas' => [], 'desconocidas' => [], 'error' => __('usuarios.importacion.archivo_vacio')];
            }

            $mapa = null;
            $desconocidas = [];
            $filas = [];
            $numero = 0;

            foreach ($hoja->getRowIterator() as $row) {
                $numero++;
                $celdas = $row->toArray();

                if ($this->filaVacia($celdas)) {
                    continue;
                }

                if ($mapa === null) {
                    $cabecera = $this->plantilla->mapearCabeceras($tipo, $celdas);
                    if ($cabecera['faltantes'] !== []) {
                        return [
                            'filas' => [],
                            'desconocidas' => [],
                            'error' => __('usuarios.importacion.cabeceras_faltantes', [
                                'columnas' => implode(', ', $cabecera['faltantes']),
                            ]),
                        ];
                    }
                    $mapa = $cabecera['mapa'];
                    $desconocidas = $cabecera['desconocidas'];

                    continue;
                }

                $cruda = [];
                foreach ($mapa as $indice => $clave) {
                    $cruda[$clave] = $celdas[$indice] ?? null;
                }

                $normalizada = $this->plantilla->normalizarFila($tipo, $cruda);

                if ($this->plantilla->esFilaEjemplo($tipo, $normalizada)) {
                    continue;
                }

                $filas[] = ['numero' => $numero, 'datos' => $normalizada];

                if (count($filas) > $maxFilas) {
                    return [
                        'filas' => [],
                        'desconocidas' => [],
                        'error' => __('usuarios.importacion.limite_filas', ['max' => $maxFilas]),
                    ];
                }
            }

            if ($mapa === null) {
                return ['filas' => [], 'desconocidas' => [], 'error' => __('usuarios.importacion.archivo_vacio')];
            }

            return ['filas' => $filas, 'desconocidas' => $desconocidas, 'error' => null];
        } finally {
            $reader->close();
        }
    }

    /** Elige la hoja `Datos` en archivos XLSX (si existe) o la primera hoja. */
    private function seleccionarHoja(CsvReader|XlsxReader $reader): mixed
    {
        $primera = null;
        foreach ($reader->getSheetIterator() as $hoja) {
            $primera ??= $hoja;
            if (strtolower($hoja->getName()) === 'datos') {
                return $hoja;
            }
        }

        return $primera;
    }

    /** Detecta `;` o `,` en la primera línea no vacía del CSV. */
    private function detectarDelimitadorCsv(string $ruta): string
    {
        $handle = fopen($ruta, 'rb');
        if ($handle === false) {
            return ';';
        }

        $linea = '';
        while (($leida = fgets($handle)) !== false) {
            if (trim($leida) !== '') {
                $linea = $leida;
                break;
            }
        }
        fclose($handle);

        return substr_count($linea, ';') >= substr_count($linea, ',') ? ';' : ',';
    }

    /** @param array<int, mixed> $celdas */
    private function filaVacia(array $celdas): bool
    {
        foreach ($celdas as $valor) {
            if ($valor !== null && trim((string) (is_scalar($valor) ? $valor : '1')) !== '') {
                return false;
            }
        }

        return true;
    }
}
