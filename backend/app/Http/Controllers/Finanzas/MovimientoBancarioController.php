<?php

namespace App\Http\Controllers\Finanzas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finanzas\IgnorarMovimientoRequest;
use App\Http\Resources\Finanzas\MovimientoBancarioResource;
use App\Models\Finanzas\MovimientoBancario;
use App\Services\Finanzas\MovimientoBancarioService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Movimientos bancarios importados (`/api/v1/finanzas/movimientos-bancarios`,
 * docs/fases/fase-6-pagos.md §6.1).
 */
class MovimientoBancarioController extends Controller
{
    public function index(Request $request, MovimientoBancarioService $service): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 25)));
        $paginado = $service->listar(
            $request->only(['cuenta_bancaria_id', 'conciliacion_id', 'estado', 'search', 'fecha_desde', 'fecha_hasta']),
            $perPage,
        );

        return response()->json([
            'status' => 200,
            'data' => MovimientoBancarioResource::collection($paginado->items())->resolve(),
            'meta' => [
                'current_page' => $paginado->currentPage(),
                'last_page' => $paginado->lastPage(),
                'per_page' => $paginado->perPage(),
                'total' => $paginado->total(),
                'from' => $paginado->firstItem(),
                'to' => $paginado->lastItem(),
            ],
        ]);
    }

    public function ignorar(IgnorarMovimientoRequest $request, int $id, MovimientoBancarioService $service): JsonResponse
    {
        $mov = MovimientoBancario::query()->find($id) ?? abort(response()->json([
            'status' => 404,
            'msg' => __('finanzas.movimiento_no_encontrado'),
        ], 404));

        $actualizado = $service->ignorar($mov, (string) $request->validated('motivo_ignorado'));

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.movimiento_ignorado'),
            'data' => MovimientoBancarioResource::make($actualizado)->resolve(),
        ]);
    }

    public function restaurar(int $id, MovimientoBancarioService $service): JsonResponse
    {
        $mov = MovimientoBancario::query()->find($id) ?? abort(response()->json([
            'status' => 404,
            'msg' => __('finanzas.movimiento_no_encontrado'),
        ], 404));

        $actualizado = $service->restaurar($mov);

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.movimiento_restaurado'),
            'data' => MovimientoBancarioResource::make($actualizado)->resolve(),
        ]);
    }
}
