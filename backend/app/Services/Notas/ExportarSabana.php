<?php

namespace App\Services\Notas;

use Illuminate\Support\Str;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Common\Entity\Style\Style;
use OpenSpout\Writer\XLSX\Writer;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Exportación de la sábana digital de una sección a Excel (`.xlsx` en streaming
 * con OpenSpout, docs/fases/fase-3-notas.md §4.4).
 */
class ExportarSabana
{
    /**
     * @param  array<string, mixed>  $sabana  Salida de `SabanaService::sabana()`.
     */
    public function descargar(array $sabana): StreamedResponse
    {
        $sec = $sabana['seccion'];
        $periodo = $sabana['periodo_escolar'];
        $esNumerica = $sec['escala'] === 'numerica';
        $materias = $sabana['materias'];
        $estudiantes = $sabana['estudiantes'];

        $slug = Str::slug(trim("{$sec['grado']}-{$sec['letra']}-{$sec['plan']}-{$periodo['nombre']}"));
        $nombreArchivo = "sabana-{$slug}.xlsx";

        return response()->streamDownload(function () use ($sec, $periodo, $esNumerica, $materias, $estudiantes) {
            $writer = new Writer;
            $writer->openToFile('php://output');
            $writer->getCurrentSheet()->setName('Sábana');

            $negrita = new Style(fontBold: true);

            // Encabezado institucional
            $writer->addRow(Row::fromValuesWithStyle(
                ['U.E.P. A.P.E.P. «La Candelaria» — Sábana de calificaciones'],
                $negrita,
                detectFormulas: false,
            ));
            $writer->addRow(Row::fromValues([
                "Periodo: {$periodo['nombre']}",
                "Sección: {$sec['grado']} {$sec['letra']}",
                "Plan: {$sec['plan']}",
                'Docente guía: '.($sec['docente_guia']['name'] ?? 'Sin asignar'),
            ], detectFormulas: false));
            $writer->addRow(Row::fromValues([], detectFormulas: false));

            // Cabeceras de columnas
            $cabeceras = ['#', 'Cédula', 'Estudiante'];
            foreach ($materias as $mat) {
                $etq = $mat['nombre_corto'] ?: $mat['codigo'];
                $cabeceras[] = "{$etq} L1";
                $cabeceras[] = "{$etq} L2";
                $cabeceras[] = "{$etq} L3";
                if ($esNumerica) {
                    $cabeceras[] = "{$etq} Def";
                }
            }

            if ($esNumerica) {
                $cabeceras[] = 'Aprobadas';
                $cabeceras[] = 'Reprobadas';
                $cabeceras[] = 'Pendientes';
            } else {
                $cabeceras[] = 'Literal final';
            }

            $writer->addRow(Row::fromValuesWithStyle($cabeceras, $negrita, detectFormulas: false));

            // Filas por estudiante
            foreach ($estudiantes as $estRow) {
                $est = $estRow['estudiante'];
                $fila = [
                    $estRow['numero_lista'] ?? '',
                    "{$est['nacionalidad']}-{$est['cedula']}",
                    "{$est['apellidos']}, {$est['nombres']}",
                ];

                foreach ($materias as $mat) {
                    $celda = $estRow['materias'][$mat['id']] ?? null;
                    $lapsos = $celda['lapsos'] ?? [1 => null, 2 => null, 3 => null];
                    $fila[] = $lapsos[1] ?? '';
                    $fila[] = $lapsos[2] ?? '';
                    $fila[] = $lapsos[3] ?? '';
                    if ($esNumerica) {
                        $fila[] = $celda['definitiva'] ?? '';
                    }
                }

                if ($esNumerica) {
                    $res = $estRow['resumen'];
                    $pendientesTexto = collect($res['materias_pendientes'])
                        ->map(fn ($p) => "{$p['materia']} ({$p['estado']})")
                        ->implode(', ');
                    $fila[] = $res['aprobadas'];
                    $fila[] = $res['reprobadas'];
                    $fila[] = $pendientesTexto;
                } else {
                    $fila[] = $estRow['resumen']['final_primaria']['nota_literal']
                        ?? ($estRow['resumen']['literal_sugerido'] ?? '');
                }

                $writer->addRow(Row::fromValues($fila, detectFormulas: false));
            }

            $writer->close();
        }, $nombreArchivo, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
