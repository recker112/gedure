<?php

namespace App\Http\Controllers\MisFinanzas;

use App\Enums\Finanzas\EstadoPagoReportado;
use App\Http\Controllers\Controller;
use App\Http\Requests\MisFinanzas\StoreMiPagoRequest;
use App\Http\Resources\Finanzas\CuentaBancariaPublicaResource;
use App\Http\Resources\Finanzas\PagoReportadoResource;
use App\Services\Finanzas\MisPagosService;
use App\Support\NombreArchivoHttp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Autoservicio de pagos reportados del representante
 * (`/api/v1/mis-finanzas/...`, docs/fases/fase-6-pagos.md §6.2).
 */
class MisPagosController extends Controller
{
    public function cuentasBancarias(MisPagosService $service): JsonResponse
    {
        $datos = $service->cuentasActivas();

        return response()->json([
            'status' => 200,
            'data' => [
                'cuentas' => CuentaBancariaPublicaResource::collection($datos['cuentas'])->resolve(),
                'bancos_ve' => $datos['bancos_ve'],
                'auto_aplicar_pagos_verificados' => $datos['auto_aplicar_pagos_verificados'],
            ],
        ]);
    }

    public function index(Request $request, MisPagosService $service): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 25)));
        $paginado = $service->listar($request->user(), $request->only(['estado', 'fecha_desde', 'fecha_hasta']), $perPage);

        return response()->json([
            'status' => 200,
            'data' => PagoReportadoResource::collection($paginado->items())->resolve(),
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

    public function store(StoreMiPagoRequest $request, MisPagosService $service): JsonResponse
    {
        $pago = $service->reportar($request->user(), $request->validated(), $request->file('comprobante'));
        $msg = $pago->estado === EstadoPagoReportado::Verificado
            ? __('finanzas.pago_reportado_verificado')
            : __('finanzas.pago_reportado');

        return response()->json([
            'status' => 201,
            'msg' => $msg,
            'data' => PagoReportadoResource::make($pago)->resolve(),
        ], 201);
    }

    public function comprobante(Request $request, int $id, MisPagosService $service): BinaryFileResponse|JsonResponse
    {
        $pago = $service->buscarPropio($request->user(), $id);

        if ($pago->comprobante_ruta === null || $pago->comprobante_ruta === '' || ! Storage::disk('local')->exists($pago->comprobante_ruta)) {
            return response()->json([
                'status' => 404,
                'msg' => __('finanzas.pago_comprobante_no_encontrado'),
            ], 404);
        }

        $ruta = Storage::disk('local')->path($pago->comprobante_ruta);
        $nombre = NombreArchivoHttp::sanitizar($pago->comprobante_nombre ?: basename($pago->comprobante_ruta), 'comprobante');
        $mime = $pago->comprobante_mime ?: 'application/octet-stream';

        $headers = [
            'Content-Type' => $mime,
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'no-store',
        ];

        if ($request->boolean('download')) {
            return response()->download($ruta, $nombre, $headers);
        }

        $headers['Content-Disposition'] = 'inline; filename="'.$nombre.'"';

        return response()->file($ruta, $headers);
    }

    public function cancelar(Request $request, int $id, MisPagosService $service): JsonResponse
    {
        $pago = $service->cancelar($request->user(), $id);

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.pago_cancelado'),
            'data' => PagoReportadoResource::make($pago)->resolve(),
        ]);
    }
}
