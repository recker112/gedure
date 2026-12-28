<?php

namespace App\Http\Resources\Comunicacion;

use App\Models\Comunicacion\Noticia;
use App\Models\Comunicacion\NoticiaImagen;

/**
 * Formatea una noticia según el contexto de acceso (`admin`, `cartelera` o `publico`)
 * para que las URLs de portada y galería apunten siempre al controlador autorizado.
 */
final class NoticiaResource
{
    /** @return array<string, mixed> */
    public static function paraContexto(Noticia $noticia, string $contexto = 'admin'): array
    {
        $prefijo = match ($contexto) {
            'publico' => "/api/v1/publico/noticias/{$noticia->slug}",
            'cartelera' => "/api/v1/comunicacion/cartelera/noticias/{$noticia->slug}",
            default => "/api/v1/comunicacion/noticias/{$noticia->id}",
        };

        $version = $noticia->updated_at?->getTimestamp() ?? time();
        $tienePortada = is_string($noticia->portada_ruta) && $noticia->portada_ruta !== '';

        $data = [
            'id' => $noticia->id,
            'titulo' => $noticia->titulo,
            'slug' => $noticia->slug,
            'categoria' => $noticia->categoria->value,
            'visibilidad' => $noticia->visibilidad->value,
            'estado' => $noticia->estado->value,
            'extracto' => $noticia->extracto,
            'contenido' => $noticia->contenido,
            'tiene_portada' => $tienePortada,
            'portada_url' => $tienePortada ? "{$prefijo}/portada?v={$version}" : null,
            'destacada' => (bool) $noticia->destacada,
            'publicada_at' => $noticia->publicada_at?->toIso8601String(),
            'imagenes_count' => (int) ($noticia->imagenes_count ?? ($noticia->relationLoaded('imagenes') ? $noticia->imagenes->count() : 0)),
            'created_at' => $noticia->created_at?->toIso8601String(),
            'updated_at' => $noticia->updated_at?->toIso8601String(),
        ];

        if ($noticia->relationLoaded('imagenes')) {
            $data['imagenes'] = $noticia->imagenes->map(fn (NoticiaImagen $img) => [
                'id' => $img->id,
                'pie' => $img->pie,
                'orden' => $img->orden,
                'url' => "{$prefijo}/imagenes/{$img->id}",
            ])->values()->all();
        }

        if ($contexto === 'admin' && $noticia->relationLoaded('creadoPor') && $noticia->creadoPor !== null) {
            $data['creado_por'] = [
                'id' => $noticia->creadoPor->id,
                'name' => $noticia->creadoPor->name,
                'username' => $noticia->creadoPor->username,
            ];
        }

        return $data;
    }

    /**
     * @param  iterable<int, Noticia>  $items
     * @return list<array<string, mixed>>
     */
    public static function coleccionParaContexto(iterable $items, string $contexto = 'admin'): array
    {
        $resultado = [];
        foreach ($items as $noticia) {
            $resultado[] = self::paraContexto($noticia, $contexto);
        }

        return $resultado;
    }
}
