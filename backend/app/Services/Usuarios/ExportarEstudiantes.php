<?php

namespace App\Services\Usuarios;

use App\Enums\Usuarios\Parentesco;
use App\Models\Usuarios\Estudiante;
use Illuminate\Database\Eloquent\Builder;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Common\Entity\Style\Style;
use OpenSpout\Writer\XLSX\Writer;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Exportación de estudiantes a Excel (`.xlsx` en streaming con OpenSpout,
 * docs/fases/fase-1-usuarios.md §4.5): una fila por estudiante con su
 * representante principal.
 */
class ExportarEstudiantes
{
    public const CABECERAS = [
        'Cédula',
        'Nacionalidad',
        'Apellidos',
        'Nombres',
        'Fecha de nacimiento',
        'Edad',
        'Sexo',
        'Estado',
        'Representante principal',
        'Cédula representante',
        'Parentesco',
        'Teléfono representante',
        'Correo representante',
    ];

    /**
     * @param  Builder<Estudiante>  $consulta
     */
    public function descargar(Builder $consulta, string $nombreArchivo = 'estudiantes.xlsx'): StreamedResponse
    {
        return response()->streamDownload(function () use ($consulta) {
            $writer = new Writer;
            $writer->openToFile('php://output');
            $writer->getCurrentSheet()->setName('Estudiantes');

            $writer->addRow(Row::fromValuesWithStyle(
                self::CABECERAS,
                new Style(fontBold: true),
                detectFormulas: false,
            ));

            $consulta->chunk(200, function ($estudiantes) use ($writer) {
                foreach ($estudiantes as $estudiante) {
                    $writer->addRow(Row::fromValues(
                        $this->fila($estudiante),
                        detectFormulas: false,
                    ));
                }
            });

            $writer->close();
        }, $nombreArchivo, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    /** @return list<int|string> */
    private function fila(Estudiante $estudiante): array
    {
        $principal = $estudiante->representantePrincipal();
        $parentesco = $principal?->pivot?->parentesco;
        $parentescoLabel = $parentesco instanceof Parentesco
            ? $parentesco->label()
            : (is_string($parentesco) ? (Parentesco::tryFrom($parentesco)?->label() ?? $parentesco) : '');

        return [
            $estudiante->cedula,
            $estudiante->nacionalidad->value,
            $estudiante->apellidos,
            $estudiante->nombres,
            $estudiante->fecha_nacimiento->format('d/m/Y'),
            $estudiante->fecha_nacimiento->age,
            $estudiante->sexo->label(),
            $estudiante->estado->label(),
            $principal?->name ?? '',
            $principal?->username ?? '',
            $parentescoLabel,
            $principal?->telefono ?? '',
            $principal?->email ?? '',
        ];
    }
}
