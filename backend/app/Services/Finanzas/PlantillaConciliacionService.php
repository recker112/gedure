<?php

namespace App\Services\Finanzas;

use OpenSpout\Common\Entity\Cell;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Common\Entity\Style\Style;
use OpenSpout\Writer\CSV\Options as CsvWriterOptions;
use OpenSpout\Writer\CSV\Writer as CsvWriter;
use OpenSpout\Writer\XLSX\Writer as XlsxWriter;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Descarga de plantilla genérica (`.xlsx` / `.csv`) para carga de estados de
 * cuenta bancarios (docs/fases/fase-6-pagos.md §4.2).
 */
class PlantillaConciliacionService
{
    /** @var list<array{clave: string, obligatoria: bool, reglas: string, ejemplo: string}> */
    private const COLUMNAS = [
        ['clave' => 'fecha', 'obligatoria' => true, 'reglas' => 'DD-MM-YYYY, DD/MM/YYYY o YYYY-MM-DD.', 'ejemplo' => '18-11-2026'],
        ['clave' => 'referencia', 'obligatoria' => true, 'reglas' => 'Referencia bancaria del abono o transferencia.', 'ejemplo' => '283745859'],
        ['clave' => 'monto', 'obligatoria' => true, 'reglas' => 'Monto en Bs. (solo créditos > 0). Acepta 1.234,56 o 1234.56.', 'ejemplo' => '117,48'],
        ['clave' => 'descripcion', 'obligatoria' => false, 'reglas' => 'Concepto o glosa del movimiento.', 'ejemplo' => 'Pago móvil representante'],
        ['clave' => 'banco_origen', 'obligatoria' => false, 'reglas' => 'Código Sudeban de 4 dígitos (opcional).', 'ejemplo' => '0108'],
    ];

    public function descargar(string $formato = 'xlsx'): StreamedResponse
    {
        $nombre = "plantilla_estado_cuenta.{$formato}";

        if ($formato === 'csv') {
            return response()->streamDownload(function () {
                $writer = new CsvWriter(new CsvWriterOptions(
                    FIELD_DELIMITER: ';',
                    SHOULD_ADD_BOM: true,
                ));
                $writer->openToFile('php://output');
                $writer->addRow(Row::fromValues(array_column(self::COLUMNAS, 'clave'), detectFormulas: false));
                $writer->addRow(Row::fromValues(array_column(self::COLUMNAS, 'ejemplo'), detectFormulas: false));
                $writer->close();
            }, $nombre, [
                'Content-Type' => 'text/csv; charset=UTF-8',
            ]);
        }

        return response()->streamDownload(function () {
            $writer = new XlsxWriter;
            $writer->openToFile('php://output');
            $writer->getCurrentSheet()->setName('Movimientos');

            $estiloOblig = new Style(fontBold: true, format: '@');
            $estiloOpc = new Style(fontBold: false, format: '@');
            $estiloTexto = new Style(format: '@');

            $writer->addRow(new Row(array_map(
                fn (array $col) => Cell::fromValue($col['clave'], $col['obligatoria'] ? $estiloOblig : $estiloOpc),
                self::COLUMNAS,
            )));
            $writer->addRow(new Row(array_map(
                fn (array $col) => Cell::fromValue($col['ejemplo'], $estiloTexto),
                self::COLUMNAS,
            )));

            $writer->addNewSheetAndMakeItCurrent()->setName('Instrucciones');
            $writer->addRow(Row::fromValuesWithStyle(
                ['Columna', 'Obligatoria', 'Formato / Reglas', 'Ejemplo'],
                new Style(fontBold: true),
                detectFormulas: false,
            ));

            foreach (self::COLUMNAS as $col) {
                $writer->addRow(Row::fromValues([
                    $col['clave'],
                    $col['obligatoria'] ? 'Sí' : 'No',
                    $col['reglas'],
                    $col['ejemplo'],
                ], detectFormulas: false));
            }

            $writer->close();
        }, $nombre, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
