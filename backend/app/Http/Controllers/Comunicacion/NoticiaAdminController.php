<?php

namespace App\Http\Controllers\Comunicacion;

use App\Http\Controllers\Controller;
use App\Http\Requests\Comunicacion\ReorderImagenesNoticiaRequest;
use App\Http\Requests\Comunicacion\StoreNoticiaRequest;
use App\Http\Requests\Comunicacion\UpdateNoticiaRequest;
use App\Http\Requests\Comunicacion\UploadImagenNoticiaRequest;
use App\Http\Resources\Comunicacion\NoticiaResource;
use App\Models\Comunicacion\Noticia;
use App\Models\Comunicacion\NoticiaImagen;
use App\Services\Comunicacion\NoticiaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Administración de noticias (CRUD, publicación, archivado, portada y galería).
 * Recibe IDs escalares para que `auth.full` y `permission:` corran siempre
 * antes del lookup en BD.
 */
class NoticiaAdminController extends Controller
{
    public function __construct(private readonly NoticiaService $noticias) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 15)));
        $page = $this->noticias->listarAdmin(
            $request->only(['search', 'categoria', 'visibilidad', 'estado']),
            $perPage,
        );

        return response()->json([
            'status' => 200,
            'data' => NoticiaResource::coleccionParaContexto($page->items(), 'admin'),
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

    public function store(StoreNoticiaRequest $request): JsonResponse
    {
        $noticia = $this->noticias->crear($request->validated(), $request->user());

        return response()->json([
            'status' => 201,
            'msg' => __('comunicacion.noticia_creada'),
            'data' => NoticiaResource::paraContexto($noticia, 'admin'),
        ], 201);
    }

    public function show(int $noticia): JsonResponse
    {
        $modelo = $this->buscar($noticia);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $modelo->load(['creadoPor:id,name,username', 'imagenes'])->loadCount('imagenes');

        return response()->json([
            'status' => 200,
            'data' => NoticiaResource::paraContexto($modelo, 'admin'),
        ]);
    }

    public function update(UpdateNoticiaRequest $request, int $noticia): JsonResponse
    {
        $modelo = $this->buscar($noticia);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->noticias->actualizar($modelo, $request->validated(), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.noticia_actualizada'),
            'data' => NoticiaResource::paraContexto($actualizada, 'admin'),
        ]);
    }

    public function destroy(int $noticia): JsonResponse
    {
        $modelo = $this->buscar($noticia);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $this->noticias->eliminar($modelo);

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.noticia_eliminada'),
        ]);
    }

    public function publicar(Request $request, int $noticia): JsonResponse
    {
        $modelo = $this->buscar($noticia);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->noticias->publicar($modelo, $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.noticia_publicada'),
            'data' => NoticiaResource::paraContexto($actualizada, 'admin'),
        ]);
    }

    public function archivar(Request $request, int $noticia): JsonResponse
    {
        $modelo = $this->buscar($noticia);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->noticias->archivar($modelo, $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.noticia_archivada'),
            'data' => NoticiaResource::paraContexto($actualizada, 'admin'),
        ]);
    }

    public function subirPortada(UploadImagenNoticiaRequest $request, int $noticia): JsonResponse
    {
        $modelo = $this->buscar($noticia);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->noticias->subirPortada($modelo, $request->file('imagen'), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.noticia_portada_actualizada'),
            'data' => NoticiaResource::paraContexto($actualizada, 'admin'),
        ]);
    }

    public function eliminarPortada(Request $request, int $noticia): JsonResponse
    {
        $modelo = $this->buscar($noticia);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $actualizada = $this->noticias->eliminarPortada($modelo, $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.noticia_portada_eliminada'),
            'data' => NoticiaResource::paraContexto($actualizada, 'admin'),
        ]);
    }

    public function portada(int $noticia): StreamedResponse|JsonResponse
    {
        $modelo = $this->buscar($noticia);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        return $this->noticias->responderImagen($modelo->portada_ruta);
    }

    public function agregarImagen(UploadImagenNoticiaRequest $request, int $noticia): JsonResponse
    {
        $modelo = $this->buscar($noticia);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $imagen = $this->noticias->agregarImagen(
            $modelo,
            $request->file('imagen'),
            $request->validated('pie'),
        );

        return response()->json([
            'status' => 201,
            'msg' => __('comunicacion.noticia_imagen_agregada'),
            'data' => [
                'id' => $imagen->id,
                'pie' => $imagen->pie,
                'orden' => $imagen->orden,
                'url' => "/api/v1/comunicacion/noticias/{$modelo->id}/imagenes/{$imagen->id}",
            ],
        ], 201);
    }

    public function reordenarImagenes(ReorderImagenesNoticiaRequest $request, int $noticia): JsonResponse
    {
        $modelo = $this->buscar($noticia);
        if ($modelo === null) {
            return $this->noEncontrada();
        }

        $imagenes = $this->noticias->reordenarImagenes($modelo, $request->validated('imagenes'));

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.noticia_galeria_orden_actualizado'),
            'data' => $imagenes->map(fn (NoticiaImagen $img) => [
                'id' => $img->id,
                'pie' => $img->pie,
                'orden' => $img->orden,
                'url' => "/api/v1/comunicacion/noticias/{$modelo->id}/imagenes/{$img->id}",
            ])->values()->all(),
        ]);
    }

    public function eliminarImagen(int $noticia, int $imagen): JsonResponse
    {
        $modelo = $this->buscar($noticia);
        $img = $modelo !== null
            ? NoticiaImagen::query()->where('noticia_id', $modelo->id)->whereKey($imagen)->first()
            : null;
        if ($img === null) {
            return response()->json([
                'status' => 404,
                'msg' => __('comunicacion.noticia_imagen_no_encontrada'),
            ], 404);
        }

        $this->noticias->eliminarImagen($modelo, $img);

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.noticia_imagen_eliminada'),
        ]);
    }

    public function imagen(int $noticia, int $imagen): StreamedResponse|JsonResponse
    {
        $img = NoticiaImagen::query()->where('noticia_id', $noticia)->whereKey($imagen)->first();
        if ($img === null) {
            return response()->json([
                'status' => 404,
                'msg' => __('comunicacion.noticia_imagen_no_encontrada'),
            ], 404);
        }

        return $this->noticias->responderImagen($img->ruta);
    }

    private function buscar(int $id): ?Noticia
    {
        return Noticia::query()->find($id);
    }

    private function noEncontrada(): JsonResponse
    {
        return response()->json([
            'status' => 404,
            'msg' => __('comunicacion.noticia_no_encontrada'),
        ], 404);
    }
}
