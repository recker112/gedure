<?php

namespace App\Http\Controllers\Comunicacion;

use App\Http\Controllers\Controller;
use App\Http\Resources\Comunicacion\ComunicadoResource;
use App\Services\Comunicacion\ComunicadoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CarteleraComunicadoController extends Controller
{
    public function __construct(private readonly ComunicadoService $comunicados) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 15)));
        $page = $this->comunicados->listarCartelera(
            $request->user(),
            $request->only(['search', 'prioridad', 'solo_no_leidos']),
            $perPage,
        );

        return response()->json([
            'status' => 200,
            'data' => ComunicadoResource::coleccionParaContexto($page->items(), 'cartelera'),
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

    public function show(Request $request, int $comunicado): JsonResponse
    {
        $resultado = $this->comunicados->leerEnCartelera($comunicado, $request->user());
        if ($resultado === null) {
            return response()->json([
                'status' => 404,
                'msg' => __('comunicacion.comunicado_no_encontrado'),
            ], 404);
        }

        return response()->json([
            'status' => 200,
            'data' => ComunicadoResource::paraContexto($resultado['comunicado'], 'cartelera'),
        ]);
    }
}
