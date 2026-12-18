<?php

namespace App\Http\Controllers\Documentos;

use App\Http\Controllers\Controller;
use App\Http\Requests\Documentos\Plantel\UpdatePlantelRequest;
use App\Http\Requests\Documentos\Plantel\UploadEscudoRequest;
use App\Http\Resources\Documentos\ConfiguracionPlantelResource;
use App\Services\Documentos\PlantelService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Configuración institucional del plantel (`/api/v1/documentos/plantel`,
 * docs/fases/fase-4-documentos.md §7.1).
 */
class PlantelController extends Controller
{
    public function __construct(private readonly PlantelService $plantel) {}

    /** `GET /documentos/plantel`. */
    public function show(): JsonResponse
    {
        $config = $this->plantel->obtener();

        return response()->json([
            'status' => 200,
            'data' => ConfiguracionPlantelResource::make($config)->resolve(),
        ]);
    }

    /** `PUT /documentos/plantel`. */
    public function update(UpdatePlantelRequest $request): JsonResponse
    {
        $config = $this->plantel->actualizar($request->user(), $request->validated());

        return response()->json([
            'status' => 200,
            'msg' => __('documentos.plantel_actualizado'),
            'data' => ConfiguracionPlantelResource::make($config)->resolve(),
        ]);
    }

    /** `POST /documentos/plantel/escudo`. */
    public function subirEscudo(UploadEscudoRequest $request): JsonResponse
    {
        $config = $this->plantel->subirEscudo($request->user(), $request->file('escudo'));

        return response()->json([
            'status' => 200,
            'msg' => __('documentos.escudo_actualizado'),
            'data' => ConfiguracionPlantelResource::make($config)->resolve(),
        ]);
    }

    /** `DELETE /documentos/plantel/escudo`. */
    public function restaurarEscudo(Request $request): JsonResponse
    {
        $config = $this->plantel->restaurarEscudo($request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('documentos.escudo_restaurado'),
            'data' => ConfiguracionPlantelResource::make($config)->resolve(),
        ]);
    }

    /** `GET /documentos/plantel/escudo`. */
    public function verEscudo(): BinaryFileResponse|JsonResponse
    {
        $ruta = $this->plantel->obtener()->rutaEscudoAbsoluta();

        if ($ruta === null) {
            return response()->json([
                'status' => 404,
                'msg' => __('documentos.escudo_no_disponible'),
            ], 404);
        }

        return response()->file($ruta, [
            'Content-Type' => 'image/png',
            'Cache-Control' => 'no-store',
        ]);
    }
}
