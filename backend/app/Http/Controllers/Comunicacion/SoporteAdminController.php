<?php

namespace App\Http\Controllers\Comunicacion;

use App\Http\Controllers\Controller;
use App\Http\Requests\Comunicacion\UpdateReporteSoporteRequest;
use App\Http\Resources\Comunicacion\ReporteSoporteResource;
use App\Models\Comunicacion\ReporteSoporte;
use App\Services\Comunicacion\SoporteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Bandeja administrativa unificada de soporte y contacto web.
 * Recibe ID escalar para que `auth.full` y `permission:` corran primero.
 */
class SoporteAdminController extends Controller
{
    public function __construct(private readonly SoporteService $soporte) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 15)));
        $page = $this->soporte->listarAdmin(
            $request->only(['origen', 'categoria', 'estado', 'search']),
            $perPage,
        );

        return response()->json([
            'status' => 200,
            'data' => ReporteSoporteResource::coleccionParaContexto($page->items(), 'admin'),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'from' => $page->firstItem(),
                'to' => $page->lastItem(),
            ],
        ]);
    }

    public function show(int $reporte): JsonResponse
    {
        $modelo = ReporteSoporte::query()
            ->with(['user:id,name,username,email', 'atendidoPor:id,name,username'])
            ->find($reporte);

        if ($modelo === null) {
            return $this->noEncontrado();
        }

        return response()->json([
            'status' => 200,
            'data' => ReporteSoporteResource::paraContexto($modelo, 'admin'),
        ]);
    }

    public function update(UpdateReporteSoporteRequest $request, int $reporte): JsonResponse
    {
        $modelo = ReporteSoporte::query()->find($reporte);
        if ($modelo === null) {
            return $this->noEncontrado();
        }

        $actualizado = $this->soporte->responder($modelo, $request->validated(), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.soporte_reporte_actualizado'),
            'data' => ReporteSoporteResource::paraContexto($actualizado, 'admin'),
        ]);
    }

    private function noEncontrado(): JsonResponse
    {
        return response()->json([
            'status' => 404,
            'msg' => __('comunicacion.soporte_reporte_no_encontrado'),
        ], 404);
    }
}
