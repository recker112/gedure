<?php

namespace App\Http\Controllers\Preseleccion;

use App\Http\Controllers\Controller;
use App\Http\Requests\Preseleccion\SaveConvocatoriaRequest;
use App\Http\Resources\Preseleccion\ConvocatoriaResource;
use App\Models\Preseleccion\Convocatoria;
use App\Services\Preseleccion\ConvocatoriaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Administración de convocatorias de preselección. Recibe IDs escalares para
 * que `auth.full` y `permission:` corran siempre antes del lookup en BD.
 */
class ConvocatoriaAdminController extends Controller
{
    public function __construct(private readonly ConvocatoriaService $convocatorias) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 15)));
        $page = $this->convocatorias->listar(
            $request->only(['estado', 'periodo_escolar_id', 'search']),
            $perPage,
        );

        return response()->json([
            'status' => 200,
            'data' => ConvocatoriaResource::collection($page->items())->resolve($request),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'from' => $page->firstItem(),
                'to' => $page->lastItem(),
            ],
        ]);
    }

    public function show(Request $request, int $convocatoria): JsonResponse
    {
        $modelo = Convocatoria::query()->find($convocatoria);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        return response()->json([
            'status' => 200,
            'data' => (new ConvocatoriaResource($this->convocatorias->detalle($modelo)))->resolve($request),
        ]);
    }

    public function store(SaveConvocatoriaRequest $request): JsonResponse
    {
        $convocatoria = $this->convocatorias->crear($request->validated(), $request->user());

        return response()->json([
            'status' => 201,
            'msg' => __('preseleccion.convocatoria_creada'),
            'data' => (new ConvocatoriaResource($convocatoria))->resolve($request),
        ], 201);
    }

    public function update(SaveConvocatoriaRequest $request, int $convocatoria): JsonResponse
    {
        $modelo = Convocatoria::query()->find($convocatoria);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->convocatorias->actualizar($modelo, $request->validated(), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('preseleccion.convocatoria_actualizada'),
            'data' => (new ConvocatoriaResource($actualizada))->resolve($request),
        ]);
    }

    public function abrir(Request $request, int $convocatoria): JsonResponse
    {
        $modelo = Convocatoria::query()->find($convocatoria);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->convocatorias->abrir($modelo, $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('preseleccion.convocatoria_abierta'),
            'data' => (new ConvocatoriaResource($actualizada))->resolve($request),
        ]);
    }

    public function cerrar(Request $request, int $convocatoria): JsonResponse
    {
        $modelo = Convocatoria::query()->find($convocatoria);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->convocatorias->cerrar($modelo, $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('preseleccion.convocatoria_cerrada'),
            'data' => (new ConvocatoriaResource($actualizada))->resolve($request),
        ]);
    }

    public function destroy(int $convocatoria): JsonResponse
    {
        $modelo = Convocatoria::query()->find($convocatoria);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $this->convocatorias->eliminar($modelo);

        return response()->json([
            'status' => 200,
            'msg' => __('preseleccion.convocatoria_eliminada'),
        ]);
    }

    private function noEncontrada(): JsonResponse
    {
        return response()->json([
            'status' => 404,
            'msg' => __('preseleccion.convocatoria_no_encontrada'),
        ], 404);
    }
}
