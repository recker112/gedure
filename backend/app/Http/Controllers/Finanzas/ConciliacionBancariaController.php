<?php

namespace App\Http\Controllers\Finanzas;

use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Http\Controllers\Controller;
use App\Http\Requests\Finanzas\ConciliacionArchivoRequest;
use App\Http\Requests\Finanzas\ReconciliarPagosRequest;
use App\Http\Resources\Finanzas\ConciliacionBancariaResource;
use App\Models\Finanzas\ConciliacionBancaria;
use App\Models\Finanzas\CuentaBancaria;
use App\Services\Finanzas\ConciliacionBancariaService;
use App\Services\Finanzas\PagoAdminService;
use App\Services\Finanzas\PlantillaConciliacionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Conciliaciones bancarias (`/api/v1/finanzas/conciliaciones`,
 * docs/fases/fase-6-pagos.md §6.1).
 */
class ConciliacionBancariaController extends Controller
{
    public function plantilla(Request $request, PlantillaConciliacionService $service): StreamedResponse
    {
        $formato = strtolower((string) $request->query('formato', 'xlsx'));
        if (! in_array($formato, ['xlsx', 'csv'], true)) {
            throw ValidationException::withMessages([
                'formato' => [__('finanzas.conciliacion_formato_plantilla_invalido')],
            ]);
        }

        return $service->descargar($formato);
    }

    public function previsualizar(ConciliacionArchivoRequest $request, ConciliacionBancariaService $service): JsonResponse
    {
        $cuenta = CuentaBancaria::query()->findOrFail((int) $request->validated('cuenta_bancaria_id'));
        $formatoRaw = $request->validated('formato');
        $formato = is_string($formatoRaw) ? FormatoEstadoCuenta::from($formatoRaw) : null;

        $data = $service->previsualizar($cuenta, $request->file('archivo'), $formato);

        return response()->json([
            'status' => 200,
            'data' => $data,
        ]);
    }

    public function index(Request $request, ConciliacionBancariaService $service): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 20)));
        $paginado = $service->listar($request->only(['cuenta_bancaria_id', 'estado']), $perPage);

        return response()->json([
            'status' => 200,
            'data' => ConciliacionBancariaResource::collection($paginado->items())->resolve(),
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

    public function store(ConciliacionArchivoRequest $request, ConciliacionBancariaService $service): JsonResponse
    {
        $cuenta = CuentaBancaria::query()->findOrFail((int) $request->validated('cuenta_bancaria_id'));
        $formatoRaw = $request->validated('formato');
        $formato = is_string($formatoRaw) ? FormatoEstadoCuenta::from($formatoRaw) : null;

        $conciliacion = $service->encolar($cuenta, $request->file('archivo'), $formato, $request->user());

        return response()->json([
            'status' => 202,
            'msg' => __('finanzas.conciliacion_encolada'),
            'data' => ConciliacionBancariaResource::make($conciliacion)->resolve(),
        ], 202);
    }

    public function show(int $id): JsonResponse
    {
        $conciliacion = ConciliacionBancaria::query()
            ->with(['cuentaBancaria:id,banco_codigo,banco_nombre,numero_cuenta', 'subidoPor:id,name,username'])
            ->find($id) ?? abort(response()->json([
                'status' => 404,
                'msg' => __('finanzas.conciliacion_no_encontrada'),
            ], 404));

        return response()->json([
            'status' => 200,
            'data' => ConciliacionBancariaResource::make($conciliacion)->resolve(),
        ]);
    }

    public function reconciliar(ReconciliarPagosRequest $request, PagoAdminService $service): JsonResponse
    {
        $cuentaId = $request->validated('cuenta_bancaria_id');
        $resultado = $service->reconciliar($cuentaId !== null ? (int) $cuentaId : null);

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.conciliacion_reconciliada'),
            'data' => $resultado,
        ]);
    }
}
