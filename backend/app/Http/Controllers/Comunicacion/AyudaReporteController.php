<?php

namespace App\Http\Controllers\Comunicacion;

use App\Http\Controllers\Controller;
use App\Http\Requests\Comunicacion\StoreReporteAyudaRequest;
use App\Http\Resources\Comunicacion\ReporteSoporteResource;
use App\Services\Comunicacion\SoporteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AyudaReporteController extends Controller
{
    public function __construct(private readonly SoporteService $soporte) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 15)));
        $page = $this->soporte->listarPropios($request->user(), $perPage);

        return response()->json([
            'status' => 200,
            'data' => ReporteSoporteResource::coleccionParaContexto($page->items(), 'usuario'),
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

    public function store(StoreReporteAyudaRequest $request): JsonResponse
    {
        $reporte = $this->soporte->crearDesdePanel(
            $request->validated(),
            $request->user(),
            $request->userAgent(),
        );

        return response()->json([
            'status' => 201,
            'msg' => __('comunicacion.soporte_reporte_creado'),
            'data' => ReporteSoporteResource::paraContexto($reporte, 'usuario'),
        ], 201);
    }
}
