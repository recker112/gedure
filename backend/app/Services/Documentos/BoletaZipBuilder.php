<?php

namespace App\Services\Documentos;

use App\Enums\Academico\EstadoInscripcion;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Seccion;
use App\Models\Documentos\Boleta;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use ZipArchive;

/**
 * Empaquetado ZIP de boletas ya generadas y construcción de nombres de descarga.
 */
class BoletaZipBuilder
{
    /**
     * Empaqueta en un ZIP temporal las boletas ya generadas en disco de la
     * sección, ordenadas por número de lista (sin renderizar ningún PDF).
     *
     * @return array{ruta: string, nombre: string}
     */
    public function construirZipSeccion(Seccion $seccion): array
    {
        $seccion->loadMissing(['grado', 'periodoEscolar']);

        $inscripciones = Inscripcion::query()
            ->select('inscripciones.*')
            ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
            ->where('inscripciones.seccion_id', $seccion->id)
            ->where('inscripciones.estado', EstadoInscripcion::Activa)
            ->with(['estudiante', 'boleta'])
            ->orderByRaw('inscripciones.numero_lista IS NULL')
            ->orderBy('inscripciones.numero_lista')
            ->orderBy('estudiantes.apellidos')
            ->orderBy('estudiantes.nombres')
            ->get();

        $archivos = [];
        foreach ($inscripciones as $idx => $insc) {
            $boleta = $insc->boleta;
            if ($boleta === null || ! $boleta->existeArchivo()) {
                continue;
            }

            $orden = str_pad((string) ($insc->numero_lista ?? ($idx + 1)), 2, '0', STR_PAD_LEFT);
            $slugNombre = Str::slug($insc->estudiante->apellidos.'-'.$insc->estudiante->nombres);
            $archivos[] = [
                'entrada' => "{$orden}_{$insc->estudiante->cedula}_{$slugNombre}.pdf",
                'ruta' => Storage::disk('local')->path($boleta->archivo),
            ];
        }

        if ($archivos === []) {
            throw ValidationException::withMessages([
                'seccion' => [__('documentos.seccion_sin_boletas_zip')],
            ]);
        }

        $rutaZip = tempnam(sys_get_temp_dir(), 'gedure_boletas_');
        if ($rutaZip === false) {
            throw new \RuntimeException('No se pudo crear el archivo temporal ZIP.');
        }

        $zip = new ZipArchive;
        if ($zip->open($rutaZip, ZipArchive::OVERWRITE | ZipArchive::CREATE) !== true) {
            @unlink($rutaZip);
            throw new \RuntimeException('No se pudo inicializar el archivo ZIP.');
        }

        foreach ($archivos as $item) {
            $zip->addFile($item['ruta'], $item['entrada']);
        }
        $zip->close();

        $slug = Str::slug("boletas-{$seccion->grado->nombre}-{$seccion->letra}-{$seccion->periodoEscolar->nombre}");

        return [
            'ruta' => $rutaZip,
            'nombre' => "{$slug}.zip",
        ];
    }

    /** Nombre de descarga amigable para una boleta individual PDF. */
    public function nombreDescarga(Boleta $boleta): string
    {
        $boleta->loadMissing(['inscripcion.estudiante', 'periodoEscolar']);
        $est = $boleta->inscripcion->estudiante;
        $slug = Str::slug("boleta-{$est->cedula}-{$est->apellidos}-{$est->nombres}-{$boleta->periodoEscolar->nombre}");

        return "{$slug}.pdf";
    }
}
