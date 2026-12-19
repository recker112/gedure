<?php

namespace App\Http\Controllers\Finanzas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finanzas\StoreExencionMorosidadRequest;
use App\Http\Resources\Finanzas\ExencionMorosidadResource;
use App\Models\Finanzas\ExencionMorosidad;
use App\Models\Usuarios\Estudiante;
use App\Services\Finanzas\MorosidadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Listado de morosidad y gestión de exenciones/convenios de pago
 * (`/api/v1/finanzas/morosidad` y `/exenciones`, docs/fases/fase-5-finanzas.md §6.1).
 */
class MorosidadController extends Controller
{
    public function index(Request $request, MorosidadService $service): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 25)));
        $resultado = $service->listarMorosos($request->only(['search', 'estado']), $perPage);
        $paginado = $resultado['paginado'];
        $config = $resultado['config'];

        return response()->json([
            'status' => 200,
            'politica' => [
                'bloquear_boletas_por_mora' => $config->bloquear_boletas_por_mora,
                'dias_gracia_mora' => $config->dias_gracia_mora,
                'umbral_deudas_vencidas_bloqueo' => $config->umbral_deudas_vencidas_bloqueo,
                'bloquear_alcance' => $config->bloquear_alcance->value,
            ],
            'data' => $resultado['filas'],
            'meta' => [
                'current_page' => $paginado->currentPage(),
                'last_page' => $paginado->lastPage(),
                'per_page' => $paginado->perPage(),
                'total' => $paginado->total(),
            ],
        ]);
    }

    public function storeExencion(StoreExencionMorosidadRequest $request, MorosidadService $service): JsonResponse
    {
        $datos = $request->validated();
        $estudiante = Estudiante::query()->findOrFail((int) $datos['estudiante_id']);
        $exencion = $service->otorgarExencion(
            $estudiante,
            $datos['hasta_fecha'] ?? null,
            $datos['motivo'],
            $request->user(),
        );

        return response()->json([
            'status' => 201,
            'msg' => __('finanzas.exencion_otorgada'),
            'data' => ExencionMorosidadResource::make($exencion)->resolve(),
        ], 201);
    }

    public function destroyExencion(Request $request, int $id, MorosidadService $service): JsonResponse
    {
        $exencion = ExencionMorosidad::query()->find($id) ?? abort(response()->json([
            'status' => 404,
            'msg' => __('finanzas.exencion_no_encontrada'),
        ], 404));

        $revocada = $service->revocarExencion($exencion, $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.exencion_revocada'),
            'data' => ExencionMorosidadResource::make($revocada)->resolve(),
        ]);
    }
}
