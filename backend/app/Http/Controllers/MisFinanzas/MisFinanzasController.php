<?php

namespace App\Http\Controllers\MisFinanzas;

use App\Http\Controllers\Controller;
use App\Http\Requests\MisFinanzas\PagarDeudaPropiaRequest;
use App\Http\Requests\MisFinanzas\TransferirSaldoPropioRequest;
use App\Http\Resources\Finanzas\DeudaAbonoResource;
use App\Http\Resources\Finanzas\DeudaResource;
use App\Http\Resources\Finanzas\MonederoMovimientoResource;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\TasaCambio;
use App\Services\Finanzas\MisFinanzasService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Autoservicio financiero del representante (`/api/v1/mis-finanzas`,
 * docs/fases/fase-5-finanzas.md §6.2).
 */
class MisFinanzasController extends Controller
{
    public function resumen(Request $request, MisFinanzasService $service): JsonResponse
    {
        return response()->json([
            'status' => 200,
            'data' => $service->resumen($request->user()),
        ]);
    }

    public function deudas(Request $request, MisFinanzasService $service): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 25)));
        $paginado = $service->deudas($request->user(), $request->only(['estado', 'estudiante_id', 'vencidas', 'mes_correspondiente']), $perPage);
        $diasGracia = ConfiguracionFinanzas::actual()->dias_gracia_mora;
        $tasa = TasaCambio::vigente('USD')?->tasa_x10000;
        $items = array_map(fn (Deuda $d) => DeudaResource::make($d)->conContexto($diasGracia, $tasa)->resolve(), $paginado->items());

        return response()->json([
            'status' => 200,
            'data' => $items,
            'meta' => [
                'current_page' => $paginado->currentPage(),
                'last_page' => $paginado->lastPage(),
                'per_page' => $paginado->perPage(),
                'total' => $paginado->total(),
            ],
        ]);
    }

    public function pagar(PagarDeudaPropiaRequest $request, int $id, MisFinanzasService $service): JsonResponse
    {
        $resultado = $service->pagarDeuda($request->user(), $id, $request->validated('monto'));
        $diasGracia = ConfiguracionFinanzas::actual()->dias_gracia_mora;
        $tasa = TasaCambio::vigente('USD')?->tasa_x10000;

        return response()->json([
            'status' => 201,
            'msg' => __('finanzas.deuda_pagada_monedero'),
            'data' => [
                'deuda' => DeudaResource::make($resultado['deuda'])->conContexto($diasGracia, $tasa)->resolve(),
                'abono' => DeudaAbonoResource::make($resultado['abono'])->resolve(),
            ],
        ], 201);
    }

    public function movimientos(Request $request, MisFinanzasService $service): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 25)));
        $detalle = $service->movimientos($request->user(), $request->only(['tipo', 'direccion']), $perPage);
        $paginado = $detalle['movimientos'];

        return response()->json([
            'status' => 200,
            'data' => MonederoMovimientoResource::collection($paginado->items())->resolve(),
            'meta' => [
                'current_page' => $paginado->currentPage(),
                'last_page' => $paginado->lastPage(),
                'per_page' => $paginado->perPage(),
                'total' => $paginado->total(),
            ],
        ]);
    }

    public function buscarDestinatario(Request $request, MisFinanzasService $service): JsonResponse
    {
        $destino = $service->buscarDestinatario($request->user(), (string) $request->query('identificador', ''));

        return response()->json([
            'status' => 200,
            'data' => [
                'id' => $destino->id,
                'name' => $destino->name,
                'username' => $destino->username,
            ],
        ]);
    }

    public function transferir(TransferirSaldoPropioRequest $request, MisFinanzasService $service): JsonResponse
    {
        $datos = $request->validated();
        $resultado = $service->transferir(
            $request->user(),
            (int) $datos['destino_user_id'],
            $datos['monto'],
            $datos['descripcion'] ?? null,
        );

        return response()->json([
            'status' => 201,
            'msg' => __('finanzas.monedero_transferencia_realizada'),
            'data' => [
                'saldo_centavos' => $resultado['origen']->saldo_centavos,
                'saldo' => $resultado['origen']->saldoDecimal(),
                'salida' => MonederoMovimientoResource::make($resultado['salida'])->resolve(),
            ],
        ], 201);
    }
}
