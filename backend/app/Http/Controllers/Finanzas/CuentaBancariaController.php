<?php

namespace App\Http\Controllers\Finanzas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finanzas\SaveCuentaBancariaRequest;
use App\Http\Resources\Finanzas\CuentaBancariaResource;
use App\Models\Finanzas\CuentaBancaria;
use App\Services\Finanzas\CuentaBancariaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Cuentas bancarias receptoras del plantel
 * (`GET/POST/PUT /api/v1/finanzas/cuentas-bancarias`,
 * docs/fases/fase-6-pagos.md §6.1).
 */
class CuentaBancariaController extends Controller
{
    public function index(Request $request, CuentaBancariaService $service): JsonResponse
    {
        $cuentas = $service->listar($request->only(['activa', 'search']));

        return response()->json([
            'status' => 200,
            'data' => CuentaBancariaResource::collection($cuentas)->resolve(),
        ]);
    }

    public function store(SaveCuentaBancariaRequest $request, CuentaBancariaService $service): JsonResponse
    {
        $cuenta = $service->crear($request->validated());

        return response()->json([
            'status' => 201,
            'msg' => __('finanzas.cuenta_bancaria_creada'),
            'data' => CuentaBancariaResource::make($cuenta)->resolve(),
        ], 201);
    }

    public function update(SaveCuentaBancariaRequest $request, int $id, CuentaBancariaService $service): JsonResponse
    {
        $cuenta = CuentaBancaria::query()->find($id) ?? abort(response()->json([
            'status' => 404,
            'msg' => __('finanzas.cuenta_bancaria_no_encontrada'),
        ], 404));

        $actualizada = $service->actualizar($cuenta, $request->validated());

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.cuenta_bancaria_actualizada'),
            'data' => CuentaBancariaResource::make($actualizada)->resolve(),
        ]);
    }
}
