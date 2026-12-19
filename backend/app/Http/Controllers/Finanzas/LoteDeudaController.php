<?php

namespace App\Http\Controllers\Finanzas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finanzas\LoteDeudaRequest;
use App\Http\Resources\Finanzas\DeudaLoteResource;
use App\Models\Finanzas\DeudaLote;
use App\Services\Finanzas\LoteDeudaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Lotes masivos de generación de deudas (`/api/v1/finanzas/lotes`,
 * docs/fases/fase-5-finanzas.md §6.1).
 */
class LoteDeudaController extends Controller
{
    public function previsualizar(LoteDeudaRequest $request, LoteDeudaService $service): JsonResponse
    {
        return response()->json([
            'status' => 200,
            'data' => $service->previsualizar($request->validated()),
        ]);
    }

    public function index(Request $request, LoteDeudaService $service): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 20)));
        $paginado = $service->listar($request->only(['periodo_escolar_id', 'estado', 'origen']), $perPage);

        return response()->json([
            'status' => 200,
            'data' => DeudaLoteResource::collection($paginado->items())->resolve(),
            'meta' => [
                'current_page' => $paginado->currentPage(),
                'last_page' => $paginado->lastPage(),
                'per_page' => $paginado->perPage(),
                'total' => $paginado->total(),
            ],
        ]);
    }

    public function store(LoteDeudaRequest $request, LoteDeudaService $service): JsonResponse
    {
        $lote = $service->encolarManual($request->validated(), $request->user()->id);

        return response()->json([
            'status' => 202,
            'msg' => __('finanzas.lote_encolado'),
            'data' => DeudaLoteResource::make($lote)->resolve(),
        ], 202);
    }

    public function show(int $id): JsonResponse
    {
        $lote = DeudaLote::query()
            ->with(['periodoEscolar:id,nombre', 'concepto:id,nombre', 'solicitadoPor:id,name,username'])
            ->find($id) ?? abort(response()->json([
                'status' => 404,
                'msg' => __('finanzas.lote_no_encontrado'),
            ], 404));

        return response()->json([
            'status' => 200,
            'data' => DeudaLoteResource::make($lote)->resolve(),
        ]);
    }
}
