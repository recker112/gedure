<?php

namespace App\Http\Controllers\Comunicacion;

use App\Http\Controllers\Controller;
use App\Http\Resources\Comunicacion\NoticiaResource;
use App\Models\Comunicacion\NoticiaImagen;
use App\Services\Comunicacion\NoticiaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Cartelera interna de noticias para usuarios autenticados (`auth.full`).
 * Expone noticias en `estado = publicada` (públicas y privadas).
 */
class CarteleraNoticiaController extends Controller
{
    public function __construct(private readonly NoticiaService $noticias) {}

    public function index(Request $request): JsonResponse
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 12)));
        $page = $this->noticias->listarCartelera($request->only(['search', 'categoria', 'visibilidad']), $perPage);

        return response()->json([
            'status' => 200,
            'data' => NoticiaResource::coleccionParaContexto($page->items(), 'cartelera'),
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

    public function show(string $slug): JsonResponse
    {
        $noticia = $this->noticias->buscarCarteleraPorSlug($slug);
        if ($noticia === null) {
            return $this->noEncontrada();
        }

        return response()->json([
            'status' => 200,
            'data' => NoticiaResource::paraContexto($noticia, 'cartelera'),
        ]);
    }

    public function portada(string $slug): StreamedResponse|JsonResponse
    {
        $noticia = $this->noticias->buscarCarteleraPorSlug($slug);
        if ($noticia === null) {
            return $this->noEncontrada();
        }

        return $this->noticias->responderImagen($noticia->portada_ruta);
    }

    public function imagen(string $slug, int $imagen): StreamedResponse|JsonResponse
    {
        $noticia = $this->noticias->buscarCarteleraPorSlug($slug);
        $img = $noticia !== null
            ? NoticiaImagen::query()->where('noticia_id', $noticia->id)->whereKey($imagen)->first()
            : null;
        if ($img === null) {
            return $this->noEncontrada();
        }

        return $this->noticias->responderImagen($img->ruta);
    }

    private function noEncontrada(): JsonResponse
    {
        return response()->json([
            'status' => 404,
            'msg' => __('comunicacion.noticia_no_encontrada'),
        ], 404);
    }
}
