<?php

namespace App\Http\Controllers\Documentos;

use App\Http\Controllers\Controller;
use App\Http\Requests\Documentos\Plantillas\UploadPlantillaRequest;
use App\Models\Documentos\PlantillaDocumento;
use App\Services\Documentos\PlantillaWordService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Gestión de plantillas Word (`.docx`) oficiales del MPPE y constancias
 * (`/api/v1/documentos/plantillas`, docs/fases/fase-4-documentos.md §7.3).
 */
class PlantillaDocumentoController extends Controller
{
    private const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    public function __construct(private readonly PlantillaWordService $plantillas) {}

    /** `GET /documentos/plantillas` */
    public function index(): JsonResponse
    {
        return response()->json([
            'status' => 200,
            'data' => $this->plantillas->listar(),
        ]);
    }

    /** `POST /documentos/plantillas/{plantillaId}/archivo` */
    public function subirArchivo(UploadPlantillaRequest $request, int $plantillaId): JsonResponse
    {
        $plantilla = $this->buscarPlantilla($plantillaId);
        $data = $this->plantillas->subirArchivo($request->user(), $plantilla, $request->file('archivo'));

        return response()->json([
            'status' => 200,
            'msg' => __('documentos.plantilla_actualizada'),
            'data' => $data,
        ]);
    }

    /** `DELETE /documentos/plantillas/{plantillaId}/archivo` */
    public function restaurarBase(Request $request, int $plantillaId): JsonResponse
    {
        $plantilla = $this->buscarPlantilla($plantillaId);
        $data = $this->plantillas->restaurarBase($request->user(), $plantilla);

        return response()->json([
            'status' => 200,
            'msg' => __('documentos.plantilla_restaurada'),
            'data' => $data,
        ]);
    }

    /** `GET /documentos/plantillas/{plantillaId}/descargar` */
    public function descargar(Request $request, int $plantillaId): BinaryFileResponse|JsonResponse
    {
        $plantilla = $this->buscarPlantilla($plantillaId);
        $archivo = $this->plantillas->rutaParaDescarga($plantilla, $request->boolean('base'));

        if (! is_file($archivo['ruta'])) {
            return response()->json([
                'status' => 404,
                'msg' => __('documentos.plantilla_archivo_no_encontrado'),
            ], 404);
        }

        return response()->download($archivo['ruta'], $archivo['nombre'], [
            'Content-Type' => self::MIME_DOCX,
            'Cache-Control' => 'no-store',
        ]);
    }

    private function buscarPlantilla(int $plantillaId): PlantillaDocumento
    {
        PlantillaDocumento::asegurarCatalogo();

        return PlantillaDocumento::query()->find($plantillaId)
            ?? abort(response()->json([
                'status' => 404,
                'msg' => __('documentos.plantilla_no_encontrada'),
            ], 404));
    }
}
