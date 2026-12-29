<?php

namespace App\Http\Controllers\Finanzas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finanzas\AprobarPagoRequest;
use App\Http\Requests\Finanzas\RechazarPagoRequest;
use App\Http\Resources\Finanzas\MovimientoBancarioResource;
use App\Http\Resources\Finanzas\PagoReportadoResource;
use App\Http\Resources\Finanzas\TasaCambioResource;
use App\Models\Finanzas\PagoReportado;
use App\Services\Finanzas\PagoAdminService;
use App\Support\NombreArchivoHttp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Administración de pagos reportados (`/api/v1/finanzas/pagos`,
 * docs/fases/fase-6-pagos.md §6.1).
 */
class PagoAdminController extends Controller
{
    public function index(Request $request, PagoAdminService $service): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 25)));
        $resultado = $service->listar(
            $request->only(['search', 'estado', 'cuenta_bancaria_id', 'metodo', 'representante_id', 'fecha_desde', 'fecha_hasta']),
            $perPage,
        );
        $paginado = $resultado['paginado'];

        return response()->json([
            'status' => 200,
            'data' => PagoReportadoResource::collection($paginado->items())->resolve(),
            'resumen' => $resultado['resumen'],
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

    public function show(int $id, PagoAdminService $service): JsonResponse
    {
        $detalle = $service->detalleConSugerencias($id) ?? abort(response()->json([
            'status' => 404,
            'msg' => __('finanzas.pago_no_encontrado'),
        ], 404));

        return response()->json([
            'status' => 200,
            'data' => PagoReportadoResource::make($detalle['pago'])->resolve(),
            'candidatos' => MovimientoBancarioResource::collection($detalle['candidatos'])->resolve(),
            'tasa_sugerida' => $detalle['tasa_sugerida'] !== null
                ? TasaCambioResource::make($detalle['tasa_sugerida'])->resolve()
                : null,
        ]);
    }

    public function comprobante(Request $request, int $id): BinaryFileResponse|JsonResponse
    {
        $pago = PagoReportado::query()->find($id) ?? abort(response()->json([
            'status' => 404,
            'msg' => __('finanzas.pago_no_encontrado'),
        ], 404));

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

    public function aprobar(AprobarPagoRequest $request, int $id, PagoAdminService $service): JsonResponse
    {
        $pago = PagoReportado::query()->find($id) ?? abort(response()->json([
            'status' => 404,
            'msg' => __('finanzas.pago_no_encontrado'),
        ], 404));

        $actualizado = $service->aprobar($pago, $request->validated(), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.pago_aprobado'),
            'data' => PagoReportadoResource::make($actualizado)->resolve(),
        ]);
    }

    public function rechazar(RechazarPagoRequest $request, int $id, PagoAdminService $service): JsonResponse
    {
        $pago = PagoReportado::query()->find($id) ?? abort(response()->json([
            'status' => 404,
            'msg' => __('finanzas.pago_no_encontrado'),
        ], 404));

        $actualizado = $service->rechazar($pago, (string) $request->validated('motivo_rechazo'), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.pago_rechazado'),
            'data' => PagoReportadoResource::make($actualizado)->resolve(),
        ]);
    }
}
