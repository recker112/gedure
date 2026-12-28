<?php

namespace App\Services\Preseleccion;

use App\Models\Preseleccion\SolicitudPreseleccion;
use Illuminate\Database\Eloquent\Builder;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Common\Entity\Style\Style;
use OpenSpout\Writer\XLSX\Writer;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Exportación de solicitudes de preselección a Excel (`.xlsx` en streaming con OpenSpout).
 */
class ExportarSolicitudes
{
    public const CABECERAS = [
        'Código',
        'Convocatoria',
        'Plan / Mención',
        'Grado / Año',
        'Estado',
        'Cédula aspirante',
        'Apellidos aspirante',
        'Nombres aspirante',
        'Fecha de nacimiento',
        'Sexo',
        'Plantel de procedencia',
        'Representante',
        'Cédula representante',
        'Parentesco',
        'Teléfono',
        'Correo',
        'Fecha cita',
        'Fecha solicitud',
    ];

    /**
     * @param  Builder<SolicitudPreseleccion>  $consulta
     */
    public function descargar(Builder $consulta, string $nombreArchivo = 'solicitudes-preseleccion.xlsx'): StreamedResponse
    {
        $tz = (string) config('app.school_timezone');

        return response()->streamDownload(function () use ($consulta, $tz) {
            $writer = new Writer;
            $writer->openToFile('php://output');
            $writer->getCurrentSheet()->setName('Solicitudes');

            $writer->addRow(Row::fromValuesWithStyle(
                self::CABECERAS,
                new Style(fontBold: true),
                detectFormulas: false,
            ));

            $consulta->chunk(200, function ($solicitudes) use ($writer, $tz) {
                foreach ($solicitudes as $solicitud) {
                    $writer->addRow(Row::fromValues(
                        $this->fila($solicitud, $tz),
                        detectFormulas: false,
                    ));
                }
            });

            $writer->close();
        }, $nombreArchivo, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    /** @return list<string> */
    private function fila(SolicitudPreseleccion $solicitud, string $tz): array
    {
        return [
            $solicitud->codigo,
            $solicitud->convocatoria?->titulo ?? '',
            $solicitud->grado?->planEstudio?->nombre ?? '',
            $solicitud->grado?->nombre ?? '',
            $solicitud->estado->label(),
            $solicitud->aspirante_cedula ?? '',
            $solicitud->aspirante_apellidos,
            $solicitud->aspirante_nombres,
            $solicitud->aspirante_fecha_nacimiento?->format('d/m/Y') ?? '',
            $solicitud->aspirante_sexo->label(),
            $solicitud->plantel_procedencia ?? '',
            $solicitud->representante_nombre,
            $solicitud->representante_cedula,
            $solicitud->parentesco->label(),
            $solicitud->representante_telefono,
            $solicitud->representante_email,
            $solicitud->cita_at?->copy()->setTimezone($tz)->format('d/m/Y h:i A') ?? '',
            $solicitud->created_at?->copy()->setTimezone($tz)->format('d/m/Y h:i A') ?? '',
        ];
    }
}
