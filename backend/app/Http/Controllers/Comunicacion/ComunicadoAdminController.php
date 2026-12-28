<?php

namespace App\Http\Controllers\Comunicacion;

use App\Enums\Comunicacion\TipoAudiencia;
use App\Http\Controllers\Controller;
use App\Http\Requests\Comunicacion\ComunicadoAudienciaRequest;
use App\Http\Requests\Comunicacion\SaveComunicadoRequest;
use App\Http\Resources\Comunicacion\ComunicadoLecturaResource;
use App\Http\Resources\Comunicacion\ComunicadoResource;
use App\Models\Comunicacion\Comunicado;
use App\Services\Comunicacion\ComunicadoAudienciaService;
use App\Services\Comunicacion\ComunicadoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Administración de comunicados. Recibe IDs escalares para que `auth.full` y
 * `permission:` corran siempre antes del lookup en BD.
 */
class ComunicadoAdminController extends Controller
{
    public function __construct(
        private readonly ComunicadoService $comunicados,
        private readonly ComunicadoAudienciaService $audiencias,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 15)));
        $page = $this->comunicados->listarAdmin(
            $request->only(['search', 'estado', 'prioridad', 'audiencia_tipo']),
            $perPage,
        );

        return response()->json([
            'status' => 200,
            'data' => ComunicadoResource::coleccionParaContexto($page->items(), 'admin'),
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

    public function store(SaveComunicadoRequest $request): JsonResponse
    {
        $comunicado = $this->comunicados->crear($request->validated(), $request->user());

        return response()->json([
            'status' => 201,
            'msg' => __('comunicacion.comunicado_creado'),
            'data' => ComunicadoResource::paraContexto($comunicado, 'admin'),
        ], 201);
    }

    public function show(int $comunicado): JsonResponse
    {
        $modelo = Comunicado::query()
            ->with('creadoPor:id,name,username')
            ->withCount(['lecturas as leidos_count' => fn ($q) => $q->whereNotNull('leido_at')])
            ->find($comunicado);

        if ($modelo === null) {
            return $this->noEncontrado();
        }

        return response()->json([
            'status' => 200,
            'data' => ComunicadoResource::paraContexto($modelo, 'admin'),
        ]);
    }

    public function update(SaveComunicadoRequest $request, int $comunicado): JsonResponse
    {
        $modelo = Comunicado::query()->find($comunicado);
        if ($modelo === null) {
            return $this->noEncontrado();
        }

        $actualizado = $this->comunicados->actualizar($modelo, $request->validated());

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.comunicado_actualizado'),
            'data' => ComunicadoResource::paraContexto($actualizado, 'admin'),
        ]);
    }

    public function destroy(int $comunicado): JsonResponse
    {
        $modelo = Comunicado::query()->find($comunicado);
        if ($modelo === null) {
            return $this->noEncontrado();
        }

        $this->comunicados->eliminar($modelo);

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.comunicado_eliminado'),
        ]);
    }

    public function previewAudiencia(ComunicadoAudienciaRequest $request): JsonResponse
    {
        $tipo = TipoAudiencia::from((string) $request->validated('audiencia_tipo'));
        $preview = $this->audiencias->previsualizar($tipo, $request->validated('audiencia_config'));

        return response()->json([
            'status' => 200,
            'data' => $preview,
        ]);
    }

    public function publicar(Request $request, int $comunicado): JsonResponse
    {
        $modelo = Comunicado::query()->find($comunicado);
        if ($modelo === null) {
            return $this->noEncontrado();
        }

        $actualizado = $this->comunicados->publicar($modelo, $request->user());

        return response()->json([
            'status' => 202,
            'msg' => __('comunicacion.comunicado_publicado'),
            'data' => ComunicadoResource::paraContexto($actualizado, 'admin'),
        ], 202);
    }

    public function archivar(int $comunicado): JsonResponse
    {
        $modelo = Comunicado::query()->find($comunicado);
        if ($modelo === null) {
            return $this->noEncontrado();
        }

        $actualizado = $this->comunicados->archivar($modelo);

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.comunicado_archivado'),
            'data' => ComunicadoResource::paraContexto($actualizado, 'admin'),
        ]);
    }

    public function lecturas(Request $request, int $comunicado): JsonResponse
    {
        $modelo = Comunicado::query()->find($comunicado);
        if ($modelo === null) {
            return $this->noEncontrado();
        }

        $perPage = min(50, max(1, (int) $request->query('per_page', 20)));
        $page = $this->comunicados->listarLecturas($modelo, $request->only(['estado', 'search']), $perPage);

        return response()->json([
            'status' => 200,
            'data' => ComunicadoLecturaResource::collection($page->items())->resolve($request),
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

    private function noEncontrado(): JsonResponse
    {
        return response()->json([
            'status' => 404,
            'msg' => __('comunicacion.comunicado_no_encontrado'),
        ], 404);
    }
}
