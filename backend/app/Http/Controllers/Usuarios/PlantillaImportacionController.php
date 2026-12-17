<?php

namespace App\Http\Controllers\Usuarios;

use App\Enums\Usuarios\TipoImportacion;
use App\Http\Controllers\Controller;
use App\Http\Requests\Usuarios\Importaciones\PlantillaImportacionRequest;
use App\Services\Usuarios\PlantillaImportacion;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Descarga de plantillas de importación (`GET /importaciones/plantilla`,
 * docs/fases/fase-1-usuarios.md §4.7).
 */
class PlantillaImportacionController extends Controller
{
    public function __invoke(PlantillaImportacionRequest $request, PlantillaImportacion $plantilla): StreamedResponse
    {
        $tipo = TipoImportacion::from((string) $request->validated('tipo'));
        $formato = (string) ($request->validated('formato') ?? 'xlsx');

        return $plantilla->descargarPlantilla($tipo, $formato);
    }
}
