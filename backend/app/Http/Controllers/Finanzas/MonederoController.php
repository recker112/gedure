<?php

namespace App\Http\Controllers\Finanzas;

use App\Enums\Finanzas\DireccionMovimiento;
use App\Enums\Finanzas\Moneda;
use App\Http\Controllers\Controller;
use App\Http\Requests\Finanzas\AjusteMonederoRequest;
use App\Http\Requests\Finanzas\TransferirMonederoRequest;
use App\Http\Resources\Finanzas\MonederoCuentaResource;
use App\Http\Resources\Finanzas\MonederoMovimientoResource;
use App\Models\User;
use App\Services\Finanzas\MonederoService;
use App\Support\Dinero;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Administración de monederos y transferencias (`GET/POST /api/v1/finanzas/monederos`,
 * docs/fases/fase-5-finanzas.md §6.1).
 */
class MonederoController extends Controller
{
    public function index(Request $request, MonederoService $service): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 25)));
        $paginado = $service->listar($request->only(['search', 'con_saldo']), $perPage);

        return response()->json([
            'status' => 200,
            'data' => MonederoCuentaResource::collection($paginado->items())->resolve(),
            'meta' => [
                'current_page' => $paginado->currentPage(),
                'last_page' => $paginado->lastPage(),
                'per_page' => $paginado->perPage(),
                'total' => $paginado->total(),
            ],
        ]);
    }

    public function show(Request $request, int $userId, MonederoService $service): JsonResponse
    {
        $user = $this->buscarUsuario($userId, true);
        $perPage = min(100, max(1, (int) $request->query('per_page', 25)));
        $detalle = $service->consultarDetalle($user, $request->only(['tipo', 'direccion']), $perPage);
        $paginado = $detalle['movimientos'];
        $tasa = $detalle['tasa_vigente'];

        return response()->json([
            'status' => 200,
            'data' => [
                'cuenta' => [
                    'user_id' => $user->id,
                    'name' => $user->name,
                    'username' => $user->username,
                    'email' => $user->email,
                    'estado' => $user->estado()->value,
                    'moneda' => 'USD',
                    'saldo_centavos' => $detalle['saldo_centavos'],
                    'saldo' => Dinero::aDecimal($detalle['saldo_centavos']),
                    'equivalente_ves_centavos' => $detalle['equivalente_ves_centavos'],
                    'equivalente_ves' => $detalle['equivalente_ves_centavos'] !== null ? Dinero::aDecimal($detalle['equivalente_ves_centavos']) : null,
                ],
                'tasa_vigente' => $tasa !== null ? [
                    'tasa_x10000' => $tasa->tasa_x10000,
                    'tasa' => $tasa->tasaDecimal(),
                    'fecha_valor' => $tasa->fecha_valor->toDateString(),
                ] : null,
                'movimientos' => MonederoMovimientoResource::collection($paginado->items())->resolve(),
            ],
            'meta' => [
                'current_page' => $paginado->currentPage(),
                'last_page' => $paginado->lastPage(),
                'per_page' => $paginado->perPage(),
                'total' => $paginado->total(),
            ],
        ]);
    }

    public function ajuste(AjusteMonederoRequest $request, int $userId, MonederoService $service): JsonResponse
    {
        $user = $this->buscarUsuario($userId, true);
        $datos = $request->validated();

        $resultado = $service->ajustarManual(
            user: $user,
            direccion: DireccionMovimiento::from($datos['direccion']),
            montoUsdDecimal: $datos['monto'] ?? null,
            monedaRecibida: Moneda::from($datos['moneda_recibida'] ?? Moneda::Usd->value),
            montoRecibidoDecimal: $datos['monto_recibido'] ?? null,
            tasaBcvDecimal: $datos['tasa_bcv'] ?? null,
            descripcion: $datos['descripcion'],
            actor: $request->user(),
            referencia: $datos['referencia'] ?? null,
            autoAplicarDeudas: (bool) ($datos['auto_aplicar_deudas'] ?? false),
        );

        return response()->json([
            'status' => 201,
            'msg' => __('finanzas.monedero_ajuste_registrado'),
            'data' => [
                'saldo_centavos' => $resultado['monedero']->saldo_centavos,
                'saldo' => $resultado['monedero']->saldoDecimal(),
                'movimiento' => MonederoMovimientoResource::make($resultado['movimiento'])->resolve(),
                'abonos_aplicados_count' => count($resultado['abonos_aplicados']),
            ],
        ], 201);
    }

    public function transferir(TransferirMonederoRequest $request, MonederoService $service): JsonResponse
    {
        $datos = $request->validated();
        $origen = $this->buscarUsuario((int) $datos['origen_user_id'], true);
        $destino = $this->buscarUsuario((int) $datos['destino_user_id'], true);

        $resultado = $service->transferir(
            origen: $origen,
            destino: $destino,
            montoUsdCentavos: Dinero::desdeDecimal($datos['monto']),
            actor: $request->user(),
            descripcion: $datos['descripcion'] ?? null,
        );

        return response()->json([
            'status' => 201,
            'msg' => __('finanzas.monedero_transferencia_realizada'),
            'data' => [
                'origen_saldo_centavos' => $resultado['origen']->saldo_centavos,
                'origen_saldo' => $resultado['origen']->saldoDecimal(),
                'destino_saldo_centavos' => $resultado['destino']->saldo_centavos,
                'destino_saldo' => $resultado['destino']->saldoDecimal(),
                'salida' => MonederoMovimientoResource::make($resultado['salida'])->resolve(),
                'entrada' => MonederoMovimientoResource::make($resultado['entrada'])->resolve(),
            ],
        ], 201);
    }

    private function buscarUsuario(int $userId, bool $withTrashed = false): User
    {
        $query = $withTrashed ? User::withTrashed() : User::query();

        return $query->find($userId) ?? abort(response()->json([
            'status' => 404,
            'msg' => __('finanzas.monedero_cuenta_no_encontrada'),
        ], 404));
    }
}
