<?php

namespace App\Http\Controllers\Preseleccion;

use App\Http\Controllers\Controller;
use App\Http\Requests\Preseleccion\AceptarSolicitudRequest;
use App\Http\Requests\Preseleccion\CambiarEstadoSolicitudRequest;
use App\Http\Requests\Preseleccion\CitarSolicitudRequest;
use App\Http\Requests\Preseleccion\IndexSolicitudesRequest;
use App\Http\Requests\Preseleccion\RechazarSolicitudRequest;
use App\Http\Requests\Preseleccion\UpdateSolicitudRequest;
use App\Http\Resources\Preseleccion\SolicitudPreseleccionResource;
use App\Models\Preseleccion\SolicitudPreseleccion;
use App\Services\Preseleccion\AceptarSolicitudService;
use App\Services\Preseleccion\ExportarSolicitudes;
use App\Services\Preseleccion\SolicitudAdminService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Administración de solicitudes de preselección. Recibe IDs escalares para que
 * `auth.full` y `permission:` corran siempre antes del lookup en BD.
 */
class SolicitudAdminController extends Controller
{
    public function __construct(
        private readonly SolicitudAdminService $solicitudes,
        private readonly AceptarSolicitudService $aceptacion,
    ) {}

    public function index(IndexSolicitudesRequest $request): JsonResponse
    {
        $filtros = $request->validated();
        $perPage = min(50, max(1, (int) ($filtros['per_page'] ?? 15)));
        $resultado = $this->solicitudes->listar($filtros, $perPage);
        $page = $resultado['page'];

        return response()->json([
            'status' => 200,
            'data' => SolicitudPreseleccionResource::collection($page->items())->resolve($request),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'from' => $page->firstItem(),
                'to' => $page->lastItem(),
            ],
            'resumen_estados' => $resultado['resumen_estados'],
        ]);
    }

    public function exportar(IndexSolicitudesRequest $request, ExportarSolicitudes $exportador): StreamedResponse
    {
        return $exportador->descargar(
            $this->solicitudes->consultaFiltrada($request->validated()),
        );
    }

    public function show(Request $request, int $solicitud): JsonResponse
    {
        $modelo = SolicitudPreseleccion::query()->find($solicitud);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        return response()->json([
            'status' => 200,
            'data' => (new SolicitudPreseleccionResource($this->solicitudes->detalle($modelo)))->resolve($request),
        ]);
    }

    public function update(UpdateSolicitudRequest $request, int $solicitud): JsonResponse
    {
        $modelo = SolicitudPreseleccion::query()->find($solicitud);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->solicitudes->actualizar($modelo, $request->validated(), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('preseleccion.solicitud_actualizada'),
            'data' => (new SolicitudPreseleccionResource($actualizada))->resolve($request),
        ]);
    }

    public function cambiarEstado(CambiarEstadoSolicitudRequest $request, int $solicitud): JsonResponse
    {
        $modelo = SolicitudPreseleccion::query()->find($solicitud);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->solicitudes->cambiarEstado($modelo, $request->validated(), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('preseleccion.solicitud_estado_actualizado'),
            'data' => (new SolicitudPreseleccionResource($actualizada))->resolve($request),
        ]);
    }

    public function citar(CitarSolicitudRequest $request, int $solicitud): JsonResponse
    {
        $modelo = SolicitudPreseleccion::query()->find($solicitud);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->solicitudes->citar($modelo, $request->validated(), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('preseleccion.solicitud_citada'),
            'data' => (new SolicitudPreseleccionResource($actualizada))->resolve($request),
        ]);
    }

    public function aceptar(AceptarSolicitudRequest $request, int $solicitud): JsonResponse
    {
        $modelo = SolicitudPreseleccion::query()->find($solicitud);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->aceptacion->aceptar($modelo, $request->validated(), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('preseleccion.solicitud_aceptada'),
            'data' => (new SolicitudPreseleccionResource($actualizada))->resolve($request),
        ]);
    }

    public function rechazar(RechazarSolicitudRequest $request, int $solicitud): JsonResponse
    {
        $modelo = SolicitudPreseleccion::query()->find($solicitud);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->solicitudes->rechazar($modelo, $request->validated(), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('preseleccion.solicitud_rechazada'),
            'data' => (new SolicitudPreseleccionResource($actualizada))->resolve($request),
        ]);
    }

    public function destroy(int $solicitud): JsonResponse
    {
        $modelo = SolicitudPreseleccion::query()->find($solicitud);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $this->solicitudes->eliminar($modelo);

        return response()->json([
            'status' => 200,
            'msg' => __('preseleccion.solicitud_eliminada'),
        ]);
    }

    private function noEncontrada(): JsonResponse
    {
        return response()->json([
            'status' => 404,
            'msg' => __('preseleccion.solicitud_no_encontrada'),
        ], 404);
    }
}
