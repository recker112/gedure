<?php

namespace App\Http\Controllers\Usuarios;

use App\Enums\Usuarios\TipoImportacion;
use App\Http\Controllers\Controller;
use App\Http\Requests\Usuarios\Importaciones\ConfirmarImportacionRequest;
use App\Http\Requests\Usuarios\Importaciones\ImportacionTargetRequest;
use App\Http\Requests\Usuarios\Importaciones\IndexFilasImportacionRequest;
use App\Http\Requests\Usuarios\Importaciones\StoreImportacionRequest;
use App\Http\Resources\Usuarios\ImportacionFilaResource;
use App\Http\Resources\Usuarios\ImportacionResource;
use App\Models\Usuarios\Importacion;
use App\Services\Usuarios\ImportacionService;
use App\Services\Usuarios\PlantillaImportacion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Importaciones masivas de usuarios y estudiantes
 * (docs/fases/fase-1-usuarios.md §4.7): subir, listar, consultar estado y
 * filas, confirmar, descartar y descargar CSV de errores.
 */
class ImportacionController extends Controller
{
    public const POR_PAGINA = 15;

    public function __construct(
        private readonly ImportacionService $importaciones,
        private readonly PlantillaImportacion $plantilla,
    ) {}

    /** `GET /importaciones`: historial de importaciones más recientes primero. */
    public function index(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', self::POR_PAGINA), 1), 100);
        $pagina = Importacion::query()
            ->with('user')
            ->orderByDesc('id')
            ->paginate($perPage);

        return response()->json([
            'status' => 200,
            'data' => ImportacionResource::collection($pagina->getCollection())->resolve(),
            'meta' => [
                'current_page' => $pagina->currentPage(),
                'last_page' => $pagina->lastPage(),
                'per_page' => $pagina->perPage(),
                'total' => $pagina->total(),
                'from' => $pagina->firstItem(),
                'to' => $pagina->lastItem(),
            ],
        ]);
    }

    /** `POST /importaciones`: sube archivo y encola validación (202). */
    public function store(StoreImportacionRequest $request): JsonResponse
    {
        $importacion = $this->importaciones->subir(
            $request->file('archivo'),
            TipoImportacion::from((string) $request->validated('tipo')),
            $request->user(),
        );

        return response()->json([
            'status' => 202,
            'msg' => __('usuarios.importacion.subida'),
            'data' => ImportacionResource::make($importacion->load('user'))->resolve(),
        ], 202);
    }

    /** `GET /importaciones/{id}`: estado, resumen y error general. */
    public function show(ImportacionTargetRequest $request): JsonResponse
    {
        return response()->json([
            'status' => 200,
            'data' => ImportacionResource::make($request->target())->resolve(),
        ]);
    }

    /** `GET /importaciones/{id}/filas`: filas paginadas, filtrables por `estado`. */
    public function filas(IndexFilasImportacionRequest $request): JsonResponse
    {
        $estado = $request->validated('estado');
        $pagina = $request->target()->filas()
            ->when(is_string($estado) && $estado !== '', fn ($q) => $q->where('estado', $estado))
            ->orderBy('numero')
            ->paginate($request->integer('per_page', IndexFilasImportacionRequest::POR_PAGINA));

        return response()->json([
            'status' => 200,
            'data' => ImportacionFilaResource::collection($pagina->getCollection())->resolve(),
            'meta' => [
                'current_page' => $pagina->currentPage(),
                'last_page' => $pagina->lastPage(),
                'per_page' => $pagina->perPage(),
                'total' => $pagina->total(),
                'from' => $pagina->firstItem(),
                'to' => $pagina->lastItem(),
            ],
        ]);
    }

    /** `POST /importaciones/{id}/confirmar`: encola la aplicación (202). */
    public function confirmar(ConfirmarImportacionRequest $request): JsonResponse
    {
        $importacion = $this->importaciones->confirmar(
            $request->target(),
            $request->validated(),
            $request->user(),
        );

        return response()->json([
            'status' => 202,
            'msg' => __('usuarios.importacion.confirmada'),
            'data' => ImportacionResource::make($importacion->load('user'))->resolve(),
        ], 202);
    }

    /** `DELETE /importaciones/{id}`: descarta una importación validada o fallida y borra el archivo. */
    public function destroy(ImportacionTargetRequest $request): JsonResponse
    {
        $importacion = $this->importaciones->descartar($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('usuarios.importacion.descartada'),
            'data' => ImportacionResource::make($importacion->load('user'))->resolve(),
        ]);
    }

    /** `GET /importaciones/{id}/errores`: descarga CSV con las filas `error` y `fallida`. */
    public function errores(ImportacionTargetRequest $request): StreamedResponse
    {
        return $this->plantilla->descargarErrores($request->target());
    }
}
