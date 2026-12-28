<?php

namespace App\Services\Usuarios\Importacion;

use App\Enums\Usuarios\EstadoFilaImportacion;
use App\Enums\Usuarios\TipoImportacion;
use App\Models\Usuarios\Importacion;
use Carbon\CarbonImmutable;
use OpenSpout\Common\Entity\Cell;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Common\Entity\Style\Style;
use OpenSpout\Writer\CSV\Options as CsvWriterOptions;
use OpenSpout\Writer\CSV\Writer as CsvWriter;
use OpenSpout\Writer\XLSX\Writer as XlsxWriter;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Escritura en streaming (OpenSpout) de las plantillas `.xlsx`/`.csv` y del
 * archivo `.csv` de filas con error (docs/fases/fase-1-usuarios.md §4.7).
 */
class EscritorImportacion
{
    /**
     * Descarga la plantilla del tipo dado en `.xlsx` (hojas `Datos` e
     * `Instrucciones`) o `.csv` (UTF-8 con BOM y separador `;`).
     *
     * @param  list<array{clave: string, obligatoria: bool, texto: bool, reglas: string, valores: string, ejemplo: string}>  $columnas
     */
    public function descargarPlantilla(TipoImportacion $tipo, array $columnas, string $formato = 'xlsx'): StreamedResponse
    {
        $nombre = "plantilla_{$tipo->value}.{$formato}";

        if ($formato === 'csv') {
            return response()->streamDownload(function () use ($columnas) {
                $writer = new CsvWriter(new CsvWriterOptions(
                    FIELD_DELIMITER: ';',
                    SHOULD_ADD_BOM: true,
                ));
                $writer->openToFile('php://output');

                $writer->addRow(Row::fromValues(
                    array_map(fn (array $c) => $c['clave'], $columnas),
                    detectFormulas: false,
                ));
                $writer->addRow(Row::fromValues(
                    array_map(fn (array $c) => $c['ejemplo'], $columnas),
                    detectFormulas: false,
                ));

                $writer->close();
            }, $nombre, [
                'Content-Type' => 'text/csv; charset=UTF-8',
            ]);
        }

        return response()->streamDownload(function () use ($columnas) {
            $writer = new XlsxWriter;
            $writer->openToFile('php://output');
            $writer->getCurrentSheet()->setName('Datos');

            $estiloOblig = new Style(fontBold: true, format: '@');
            $estiloOpcional = new Style(fontBold: false, format: '@');
            $estiloTexto = new Style(format: '@');

            $writer->addRow(new Row(array_map(
                fn (array $c) => Cell::fromValue($c['clave'], $c['obligatoria'] ? $estiloOblig : $estiloOpcional),
                $columnas,
            )));

            $writer->addRow(new Row(array_map(
                fn (array $c) => Cell::fromValue($c['ejemplo'], $c['texto'] ? $estiloTexto : null),
                $columnas,
            )));

            $writer->addNewSheetAndMakeItCurrent()->setName('Instrucciones');
            $writer->addRow(Row::fromValuesWithStyle(
                ['Columna', 'Obligatoria', 'Formato / Reglas', 'Valores admitidos', 'Ejemplo'],
                new Style(fontBold: true),
                detectFormulas: false,
            ));

            foreach ($columnas as $col) {
                $writer->addRow(Row::fromValues([
                    $col['clave'],
                    $col['obligatoria'] ? 'Sí' : 'No',
                    $col['reglas'],
                    $col['valores'],
                    $col['ejemplo'],
                ], detectFormulas: false));
            }

            $writer->close();
        }, $nombre, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    /**
     * Exporta `.csv` (UTF-8 con BOM, `;`) con las filas `error` y `fallida`,
     * sus datos en formato de plantilla y la columna `errores` al final.
     *
     * @param  list<string>  $cabeceras
     */
    public function descargarErrores(Importacion $importacion, array $cabeceras): StreamedResponse
    {
        $nombre = "errores_importacion_{$importacion->id}.csv";

        return response()->streamDownload(function () use ($importacion, $cabeceras) {
            $writer = new CsvWriter(new CsvWriterOptions(
                FIELD_DELIMITER: ';',
                SHOULD_ADD_BOM: true,
            ));
            $writer->openToFile('php://output');

            $writer->addRow(Row::fromValues([...$cabeceras, 'errores'], detectFormulas: false));

            $importacion->filas()
                ->whereIn('estado', [EstadoFilaImportacion::Error->value, EstadoFilaImportacion::Fallida->value])
                ->orderBy('numero')
                ->chunk(200, function ($filas) use ($writer, $cabeceras) {
                    foreach ($filas as $fila) {
                        $datos = is_array($fila->datos) ? $fila->datos : [];
                        $valores = array_map(
                            fn (string $col) => $this->formatearParaCsv($col, $datos[$col] ?? null),
                            $cabeceras,
                        );
                        $valores[] = $this->resumirErrores($fila->errores);

                        $writer->addRow(Row::fromValues($valores, detectFormulas: false));
                    }
                });

            $writer->close();
        }, $nombre, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function formatearParaCsv(string $columna, mixed $valor): string
    {
        if ($valor === null) {
            return '';
        }

        if ($columna === 'principal' && is_bool($valor)) {
            return $valor ? 'si' : 'no';
        }

        if ($columna === 'estudiante_fecha_nacimiento' && is_string($valor) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $valor) === 1) {
            $fecha = CarbonImmutable::createFromFormat('!Y-m-d', $valor);

            return $fecha !== false ? $fecha->format('d/m/Y') : $valor;
        }

        return is_scalar($valor) ? (string) $valor : '';
    }

    /** @param array<string, list<string>>|null $errores */
    private function resumirErrores(?array $errores): string
    {
        if ($errores === null || $errores === []) {
            return '';
        }

        $partes = [];
        foreach ($errores as $campo => $mensajes) {
            foreach ($mensajes as $msg) {
                $partes[] = "{$campo}: {$msg}";
            }
        }

        return implode(' | ', $partes);
    }
}
