<?php

namespace App\Services\Finanzas\Parsers;

use Illuminate\Validation\ValidationException;
use Smalot\PdfParser\Page;
use Smalot\PdfParser\Parser as PdfParser;
use Throwable;

/**
 * Extrae líneas visuales ordenadas de estados de cuenta bancarios en PDF
 * digital usando coordenadas (x, y) vía `smalot/pdfparser`.
 */
class LectorPdfBancario
{
    private const TOLERANCIA_Y = 2.5;

    /**
     * @return list<array{pagina: int, numero: int, texto: string}>
     */
    public function leerLineas(string $ruta): array
    {
        try {
            $pdf = (new PdfParser)->parseFile($ruta);
            $paginas = $pdf->getPages();
        } catch (Throwable) {
            throw ValidationException::withMessages([
                'archivo' => [__('finanzas.conciliacion_pdf_ilegible')],
            ]);
        }

        $lineas = [];
        $numeroPagina = 0;
        $numeroLinea = 0;

        foreach ($paginas as $pagina) {
            $numeroPagina++;

            try {
                $textos = $this->extraerLineasPagina($pagina);
            } catch (Throwable) {
                throw ValidationException::withMessages([
                    'archivo' => [__('finanzas.conciliacion_pdf_ilegible')],
                ]);
            }

            foreach ($textos as $texto) {
                $limpio = $this->normalizarEspacios($texto);
                if ($limpio === '') {
                    continue;
                }

                $numeroLinea++;
                $lineas[] = [
                    'pagina' => $numeroPagina,
                    'numero' => $numeroLinea,
                    'texto' => $limpio,
                ];
            }
        }

        return $lineas;
    }

    /** @return list<string> */
    private function extraerLineasPagina(Page $pagina): array
    {
        $items = $pagina->getDataTm();
        if (! is_array($items) || $items === []) {
            return $this->extraerFallbackTexto($pagina);
        }

        /** @var list<array{x: float, y: float, texto: string}> $fragmentos */
        $fragmentos = [];
        foreach ($items as $item) {
            if (! is_array($item) || count($item) < 2) {
                continue;
            }

            $tm = $item[0];
            $texto = $item[1];
            if (! is_array($tm) || ! isset($tm[4], $tm[5]) || ! is_numeric($tm[4]) || ! is_numeric($tm[5]) || ! is_scalar($texto)) {
                continue;
            }

            $limpio = $this->normalizarEspacios((string) $texto);
            if ($limpio === '') {
                continue;
            }

            $fragmentos[] = [
                'x' => (float) $tm[4],
                'y' => (float) $tm[5],
                'texto' => $limpio,
            ];
        }

        if ($fragmentos === []) {
            return $this->extraerFallbackTexto($pagina);
        }

        usort($fragmentos, function (array $a, array $b): int {
            if (abs($a['y'] - $b['y']) > self::TOLERANCIA_Y) {
                return $b['y'] <=> $a['y'];
            }

            return $a['x'] <=> $b['x'];
        });

        /** @var list<array{y: float, items: list<array{x: float, y: float, texto: string}>}> $grupos */
        $grupos = [];
        foreach ($fragmentos as $frag) {
            $ultimoIdx = count($grupos) - 1;
            if ($ultimoIdx >= 0 && abs($frag['y'] - $grupos[$ultimoIdx]['y']) <= self::TOLERANCIA_Y) {
                $grupos[$ultimoIdx]['items'][] = $frag;
            } else {
                $grupos[] = ['y' => $frag['y'], 'items' => [$frag]];
            }
        }

        $resultado = [];
        foreach ($grupos as $grupo) {
            usort($grupo['items'], fn (array $a, array $b): int => $a['x'] <=> $b['x']);
            $partes = array_column($grupo['items'], 'texto');
            $resultado[] = implode(' ', $partes);
        }

        return $resultado;
    }

    /** @return list<string> */
    private function extraerFallbackTexto(Page $pagina): array
    {
        $texto = $pagina->getText();
        if (! is_string($texto) || trim($texto) === '') {
            return [];
        }

        return preg_split("/\r\n|\n|\r/", $texto) ?: [];
    }

    private function normalizarEspacios(string $texto): string
    {
        $limpio = str_replace("\xc2\xa0", ' ', $texto);
        $limpio = preg_replace('/\s+/u', ' ', $limpio) ?? $limpio;

        return trim($limpio);
    }
}
