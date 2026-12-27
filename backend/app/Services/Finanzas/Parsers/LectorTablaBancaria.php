<?php

namespace App\Services\Finanzas\Parsers;

use DOMDocument;
use DOMXPath;
use Illuminate\Validation\ValidationException;
use OpenSpout\Reader\XLSX\Reader as XlsxReader;

/**
 * Lectura unificada de archivos `.xlsx`, `.xls` (tabla HTML exportada por el
 * portal de Banco Bicentenario) y `.csv`/`.txt` con detección de codificación
 * y delimitador.
 */
class LectorTablaBancaria
{
    /**
     * @return list<array{numero: int, celdas: list<mixed>}>
     */
    public function leerFilas(string $ruta, string $extension, ?string $delimitadorForzado = null): array
    {
        $ext = strtolower(trim($extension, '.'));

        if ($ext === 'pdf' || $this->esPdf($ruta)) {
            throw ValidationException::withMessages([
                'archivo' => [__('finanzas.conciliacion_pdf_no_soportado')],
            ]);
        }

        if ($this->esTablaHtml($ruta, $ext)) {
            return $this->leerHtml($ruta);
        }

        if ($ext === 'xlsx') {
            return $this->leerXlsx($ruta);
        }

        return $this->leerCsv($ruta, $delimitadorForzado);
    }

    private function esPdf(string $ruta): bool
    {
        $inicio = @file_get_contents($ruta, false, null, 0, 5);

        return is_string($inicio) && str_starts_with($inicio, '%PDF-');
    }

    private function esTablaHtml(string $ruta, string $ext): bool
    {
        $inicio = @file_get_contents($ruta, false, null, 0, 2048);
        $muestra = is_string($inicio) ? strtolower($inicio) : '';

        if ($ext === 'xls') {
            return true;
        }

        return str_contains($muestra, '<table')
            || str_contains($muestra, '<html')
            || str_contains($muestra, '<!doctype');
    }

    /** @return list<array{numero: int, celdas: list<mixed>}> */
    private function leerHtml(string $ruta): array
    {
        $contenido = @file_get_contents($ruta);
        if (! is_string($contenido) || trim($contenido) === '') {
            return [];
        }

        $contenido = $this->asegurarUtf8($contenido);
        if (! str_contains(strtolower($contenido), 'charset=')) {
            $contenido = '<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">'.$contenido;
        }

        $doc = new DOMDocument;
        $previo = libxml_use_internal_errors(true);
        $doc->loadHTML($contenido, LIBXML_NOWARNING | LIBXML_NOERROR);
        libxml_clear_errors();
        libxml_use_internal_errors($previo);

        $xpath = new DOMXPath($doc);
        $nodosFila = $xpath->query('//tr');
        if ($nodosFila === false) {
            return [];
        }

        $filas = [];
        $numero = 0;

        foreach ($nodosFila as $tr) {
            $numero++;
            $celdas = [];
            $nodosCelda = $xpath->query('./th|./td', $tr);
            if ($nodosCelda !== false) {
                foreach ($nodosCelda as $celda) {
                    $texto = preg_replace('/\s+/u', ' ', str_replace("\xc2\xa0", ' ', $celda->textContent)) ?? '';
                    $celdas[] = trim($texto);
                }
            }
            $filas[] = ['numero' => $numero, 'celdas' => $celdas];
        }

        return $filas;
    }

    /** @return list<array{numero: int, celdas: list<mixed>}> */
    private function leerXlsx(string $ruta): array
    {
        $reader = new XlsxReader;
        $reader->open($ruta);

        try {
            $primera = null;
            $preferida = null;

            foreach ($reader->getSheetIterator() as $hoja) {
                $primera ??= $hoja;
                $nombre = mb_strtolower($hoja->getName(), 'UTF-8');
                if (in_array($nombre, ['datos', 'movimientos'], true)) {
                    $preferida = $hoja;
                    break;
                }
            }

            $hojaSeleccionada = $preferida ?? $primera;
            if ($hojaSeleccionada === null) {
                return [];
            }

            $filas = [];
            $numero = 0;

            foreach ($hojaSeleccionada->getRowIterator() as $row) {
                $numero++;
                $filas[] = ['numero' => $numero, 'celdas' => array_values($row->toArray())];
            }

            return $filas;
        } finally {
            $reader->close();
        }
    }

    /** @return list<array{numero: int, celdas: list<mixed>}> */
    private function leerCsv(string $ruta, ?string $delimitadorForzado): array
    {
        $contenido = @file_get_contents($ruta);
        if (! is_string($contenido) || trim($contenido) === '') {
            return [];
        }

        $contenido = $this->asegurarUtf8($contenido);
        $delimitador = ($delimitadorForzado !== null && $delimitadorForzado !== '')
            ? ($delimitadorForzado === '\t' ? "\t" : $delimitadorForzado)
            : $this->detectarDelimitador($contenido);

        $stream = fopen('php://temp', 'r+b');
        if ($stream === false) {
            return [];
        }

        fwrite($stream, $contenido);
        rewind($stream);

        $filas = [];
        $numero = 0;

        try {
            while (($celdas = fgetcsv($stream, 0, $delimitador, '"', '\\')) !== false) {
                $numero++;
                $filas[] = ['numero' => $numero, 'celdas' => array_map(fn ($v) => trim((string) $v), $celdas)];
            }
        } finally {
            fclose($stream);
        }

        return $filas;
    }

    private function asegurarUtf8(string $contenido): string
    {
        if (str_starts_with($contenido, "\xEF\xBB\xBF")) {
            $contenido = substr($contenido, 3);
        }

        if (! mb_check_encoding($contenido, 'UTF-8')) {
            $convertido = @mb_convert_encoding($contenido, 'UTF-8', 'Windows-1252');
            if (is_string($convertido)) {
                return $convertido;
            }
        }

        return $contenido;
    }

    private function detectarDelimitador(string $contenido): string
    {
        $lineas = preg_split("/\r\n|\n|\r/", $contenido) ?: [];
        $conteos = [';' => 0, ',' => 0, "\t" => 0];
        $evaluadas = 0;

        foreach ($lineas as $linea) {
            if (trim($linea) === '') {
                continue;
            }

            foreach (array_keys($conteos) as $sep) {
                $conteos[$sep] += substr_count($linea, $sep);
            }

            $evaluadas++;
            if ($evaluadas >= 15) {
                break;
            }
        }

        arsort($conteos);
        $mejor = (string) array_key_first($conteos);

        return $conteos[$mejor] > 0 ? $mejor : ';';
    }
}
