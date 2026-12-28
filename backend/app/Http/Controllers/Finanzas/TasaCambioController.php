<?php

namespace App\Http\Controllers\Finanzas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finanzas\StoreTasaCambioRequest;
use App\Http\Resources\Finanzas\TasaCambioResource;
use App\Services\Finanzas\TasaBcvService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

/**
 * Tasa oficial del BCV e historial (`GET/POST /api/v1/finanzas/tasas`,
 * docs/fases/fase-5-finanzas.md §6.1).
 */
class TasaCambioController extends Controller
{
    public function index(Request $request, TasaBcvService $service): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 15)));
        $vigente = $service->vigente()?->load('registradaPor:id,name,username');
        $paginado = $service->listar($perPage);

        return response()->json([
            'status' => 200,
            'vigente' => $vigente !== null ? TasaCambioResource::make($vigente)->resolve() : null,
            'data' => TasaCambioResource::collection($paginado->items())->resolve(),
            'meta' => [
                'current_page' => $paginado->currentPage(),
                'last_page' => $paginado->lastPage(),
                'per_page' => $paginado->perPage(),
                'total' => $paginado->total(),
            ],
        ]);
    }

    public function store(StoreTasaCambioRequest $request, TasaBcvService $service): JsonResponse
    {
        $datos = $request->validated();
        $tasa = $service->registrarManual(
            tasaDecimal: $datos['tasa'],
            fechaValor: $datos['fecha_valor'],
            actor: $request->user(),
            observacion: $datos['observacion'] ?? null,
        );

        return response()->json([
            'status' => 201,
            'msg' => __('finanzas.tasa_registrada'),
            'data' => TasaCambioResource::make($tasa)->resolve(),
        ], 201);
    }

    public function sincronizar(Request $request, TasaBcvService $service): JsonResponse
    {
        try {
            $tasa = $service->sincronizar($request->user());
        } catch (RuntimeException $e) {
            return response()->json([
                'status' => 502,
                'msg' => $e->getMessage(),
            ], 502);
        }

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.tasa_sincronizada'),
            'data' => TasaCambioResource::make($tasa)->resolve(),
        ]);
    }
}
