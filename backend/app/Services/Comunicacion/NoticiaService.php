<?php

namespace App\Services\Comunicacion;

use App\Enums\Comunicacion\CategoriaNoticia;
use App\Enums\Comunicacion\EstadoPublicacion;
use App\Enums\Comunicacion\VisibilidadNoticia;
use App\Models\Comunicacion\Noticia;
use App\Models\Comunicacion\NoticiaImagen;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Gestión de noticias públicas y privadas con portada y galería (máx. 8 fotos)
 * almacenadas en disco privado `local` (docs/fases/fase-7-comunicacion.md §2.4).
 */
class NoticiaService
{
    public const MAX_GALERIA = 8;

    /**
     * @param  array<string, mixed>  $filtros
     * @return LengthAwarePaginator<int, Noticia>
     */
    public function listarAdmin(array $filtros = [], int $perPage = 15): LengthAwarePaginator
    {
        $query = Noticia::query()
            ->with(['creadoPor:id,name,username'])
            ->withCount('imagenes')
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        $this->aplicarFiltrosComunes($query, $filtros);

        if (! empty($filtros['visibilidad']) && ($vis = VisibilidadNoticia::tryFrom((string) $filtros['visibilidad'])) !== null) {
            $query->where('visibilidad', $vis->value);
        }

        if (! empty($filtros['estado']) && ($est = EstadoPublicacion::tryFrom((string) $filtros['estado'])) !== null) {
            $query->where('estado', $est->value);
        }

        return $query->paginate($perPage);
    }

    /**
     * @param  array<string, mixed>  $filtros
     * @return LengthAwarePaginator<int, Noticia>
     */
    public function listarPublicas(array $filtros = [], int $perPage = 12): LengthAwarePaginator
    {
        $query = Noticia::query()
            ->publicas()
            ->publicadas()
            ->withCount('imagenes')
            ->orderByDesc('destacada')
            ->orderByDesc('publicada_at')
            ->orderByDesc('id');

        $this->aplicarFiltrosComunes($query, $filtros);

        if (filter_var($filtros['destacadas'] ?? false, FILTER_VALIDATE_BOOLEAN)) {
            $query->where('destacada', true);
        }

        return $query->paginate($perPage);
    }

    /**
     * @param  array<string, mixed>  $filtros
     * @return LengthAwarePaginator<int, Noticia>
     */
    public function listarCartelera(array $filtros = [], int $perPage = 12): LengthAwarePaginator
    {
        $query = Noticia::query()
            ->publicadas()
            ->withCount('imagenes')
            ->orderByDesc('destacada')
            ->orderByDesc('publicada_at')
            ->orderByDesc('id');

        $this->aplicarFiltrosComunes($query, $filtros);

        if (! empty($filtros['visibilidad']) && ($vis = VisibilidadNoticia::tryFrom((string) $filtros['visibilidad'])) !== null) {
            $query->where('visibilidad', $vis->value);
        }

        return $query->paginate($perPage);
    }

    public function buscarPublicaPorSlug(string $slug): ?Noticia
    {
        return Noticia::query()
            ->publicas()
            ->publicadas()
            ->with(['imagenes'])
            ->withCount('imagenes')
            ->where('slug', $slug)
            ->first();
    }

    public function buscarCarteleraPorSlug(string $slug): ?Noticia
    {
        return Noticia::query()
            ->publicadas()
            ->with(['imagenes'])
            ->withCount('imagenes')
            ->where('slug', $slug)
            ->first();
    }

    /** @param array<string, mixed> $datos */
    public function crear(array $datos, User $actor): Noticia
    {
        $slugBase = ! empty($datos['slug']) ? (string) $datos['slug'] : (string) $datos['titulo'];

        $noticia = Noticia::query()->create([
            'titulo' => trim((string) $datos['titulo']),
            'slug' => $this->generarSlugUnico($slugBase),
            'categoria' => $datos['categoria'],
            'visibilidad' => $datos['visibilidad'],
            'estado' => EstadoPublicacion::Borrador,
            'extracto' => trim((string) $datos['extracto']),
            'contenido' => (string) $datos['contenido'],
            'destacada' => (bool) ($datos['destacada'] ?? false),
            'creado_por' => $actor->id,
            'actualizado_por' => $actor->id,
        ]);

        return $noticia->load(['creadoPor:id,name,username', 'imagenes'])->loadCount('imagenes');
    }

    /** @param array<string, mixed> $datos */
    public function actualizar(Noticia $noticia, array $datos, User $actor): Noticia
    {
        if (array_key_exists('slug', $datos) && $datos['slug'] !== null && trim((string) $datos['slug']) !== '') {
            $slugSolicitado = Str::slug((string) $datos['slug']);
            if ($slugSolicitado !== $noticia->slug) {
                if ($noticia->estado !== EstadoPublicacion::Borrador) {
                    throw ValidationException::withMessages([
                        'slug' => [__('comunicacion.noticia_slug_bloqueado')],
                    ]);
                }

                $noticia->slug = $this->generarSlugUnico($slugSolicitado, $noticia->id);
            }
        }

        foreach (['titulo', 'extracto'] as $campo) {
            if (array_key_exists($campo, $datos)) {
                $noticia->{$campo} = trim((string) $datos[$campo]);
            }
        }

        foreach (['categoria', 'visibilidad', 'contenido', 'destacada'] as $campo) {
            if (array_key_exists($campo, $datos)) {
                $noticia->{$campo} = $datos[$campo];
            }
        }

        $noticia->actualizado_por = $actor->id;
        $noticia->save();

        return $noticia->fresh(['creadoPor:id,name,username', 'imagenes'])->loadCount('imagenes');
    }

    public function publicar(Noticia $noticia, User $actor): Noticia
    {
        $noticia->forceFill([
            'estado' => EstadoPublicacion::Publicada,
            'publicada_at' => $noticia->publicada_at ?? now(),
            'actualizado_por' => $actor->id,
        ])->save();

        return $noticia->fresh(['creadoPor:id,name,username', 'imagenes'])->loadCount('imagenes');
    }

    public function archivar(Noticia $noticia, User $actor): Noticia
    {
        $noticia->forceFill([
            'estado' => EstadoPublicacion::Archivada,
            'actualizado_por' => $actor->id,
        ])->save();

        return $noticia->fresh(['creadoPor:id,name,username', 'imagenes'])->loadCount('imagenes');
    }

    public function eliminar(Noticia $noticia): void
    {
        $noticia->delete();
    }

    public function subirPortada(Noticia $noticia, UploadedFile $archivo, User $actor): Noticia
    {
        $rutaAnterior = $noticia->portada_ruta;
        $ext = $this->extensionSegura($archivo);
        $directorio = "comunicacion/noticias/{$noticia->id}";
        $nombre = 'portada_'.Str::uuid()->toString().".{$ext}";
        $ruta = "{$directorio}/{$nombre}";

        Storage::disk('local')->putFileAs($directorio, $archivo, $nombre);

        $noticia->forceFill([
            'portada_ruta' => $ruta,
            'actualizado_por' => $actor->id,
        ])->save();

        if (is_string($rutaAnterior) && $rutaAnterior !== '' && $rutaAnterior !== $ruta) {
            Storage::disk('local')->delete($rutaAnterior);
        }

        return $noticia->fresh(['creadoPor:id,name,username', 'imagenes'])->loadCount('imagenes');
    }

    public function eliminarPortada(Noticia $noticia, User $actor): Noticia
    {
        $rutaAnterior = $noticia->portada_ruta;
        $noticia->forceFill([
            'portada_ruta' => null,
            'actualizado_por' => $actor->id,
        ])->save();

        if (is_string($rutaAnterior) && $rutaAnterior !== '') {
            Storage::disk('local')->delete($rutaAnterior);
        }

        return $noticia->fresh(['creadoPor:id,name,username', 'imagenes'])->loadCount('imagenes');
    }

    public function agregarImagen(Noticia $noticia, UploadedFile $archivo, ?string $pie = null): NoticiaImagen
    {
        if ($noticia->imagenes()->count() >= self::MAX_GALERIA) {
            throw ValidationException::withMessages([
                'imagen' => [__('comunicacion.noticia_galeria_llena', ['max' => self::MAX_GALERIA])],
            ]);
        }

        $ext = $this->extensionSegura($archivo);
        $directorio = "comunicacion/noticias/{$noticia->id}/galeria";
        $nombre = Str::uuid()->toString().".{$ext}";
        $ruta = "{$directorio}/{$nombre}";

        Storage::disk('local')->putFileAs($directorio, $archivo, $nombre);

        $siguienteOrden = ((int) $noticia->imagenes()->max('orden')) + 1;

        return $noticia->imagenes()->create([
            'ruta' => $ruta,
            'pie' => $pie !== null && trim($pie) !== '' ? trim($pie) : null,
            'orden' => $siguienteOrden,
        ]);
    }

    /**
     * @param  list<array{id: int, orden: int, pie?: ?string}>  $items
     * @return Collection<int, NoticiaImagen>
     */
    public function reordenarImagenes(Noticia $noticia, array $items): Collection
    {
        return DB::transaction(function () use ($noticia, $items): Collection {
            $existentes = $noticia->imagenes()->pluck('id')->all();
            $existentesMap = array_flip($existentes);

            foreach ($items as $item) {
                if (! isset($existentesMap[(int) $item['id']])) {
                    throw ValidationException::withMessages([
                        'imagenes' => [__('comunicacion.noticia_imagen_ajena')],
                    ]);
                }
            }

            foreach ($items as $item) {
                $updates = ['orden' => (int) $item['orden']];
                if (array_key_exists('pie', $item)) {
                    $pie = $item['pie'];
                    $updates['pie'] = is_string($pie) && trim($pie) !== '' ? trim($pie) : null;
                }

                NoticiaImagen::query()
                    ->where('noticia_id', $noticia->id)
                    ->whereKey((int) $item['id'])
                    ->update($updates);
            }

            return $noticia->imagenes()->get();
        });
    }

    public function eliminarImagen(Noticia $noticia, NoticiaImagen $imagen): void
    {
        if ((int) $imagen->noticia_id !== (int) $noticia->id) {
            abort(response()->json([
                'status' => 404,
                'msg' => __('comunicacion.noticia_imagen_no_encontrada'),
            ], 404));
        }

        $ruta = $imagen->ruta;
        $imagen->delete();

        if (is_string($ruta) && $ruta !== '') {
            Storage::disk('local')->delete($ruta);
        }
    }

    public function responderImagen(?string $ruta, bool $cachePublica = false): StreamedResponse|JsonResponse
    {
        if (! is_string($ruta) || $ruta === '' || ! Storage::disk('local')->exists($ruta)) {
            return response()->json([
                'status' => 404,
                'msg' => __('comunicacion.noticia_imagen_no_encontrada'),
            ], 404);
        }

        return Storage::disk('local')->response($ruta, null, [
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => $cachePublica ? 'public, max-age=86400' : 'private, max-age=3600',
            'Content-Disposition' => 'inline',
        ]);
    }

    private function aplicarFiltrosComunes($query, array $filtros): void
    {
        if (! empty($filtros['search']) && is_string($filtros['search']) && ($texto = trim($filtros['search'])) !== '') {
            $like = '%'.addcslashes($texto, '\\%_').'%';
            $query->where(fn ($w) => $w
                ->where('titulo', 'like', $like)
                ->orWhere('extracto', 'like', $like)
                ->orWhere('slug', 'like', $like));
        }

        if (! empty($filtros['categoria']) && ($cat = CategoriaNoticia::tryFrom((string) $filtros['categoria'])) !== null) {
            $query->where('categoria', $cat->value);
        }
    }

    private function generarSlugUnico(string $texto, ?int $ignorarId = null): string
    {
        $base = Str::slug($texto);
        if ($base === '') {
            $base = 'noticia';
        }
        $base = mb_substr($base, 0, 185);
        $slug = $base;
        $contador = 2;

        while (
            Noticia::withTrashed()
                ->when($ignorarId !== null, fn ($q) => $q->whereKeyNot($ignorarId))
                ->where('slug', $slug)
                ->exists()
        ) {
            $sufijo = "-{$contador}";
            $slug = mb_substr($base, 0, 195 - strlen($sufijo)).$sufijo;
            $contador++;
        }

        return $slug;
    }

    private function extensionSegura(UploadedFile $archivo): string
    {
        return match ($archivo->getMimeType()) {
            'image/png' => 'png',
            'image/webp' => 'webp',
            default => 'jpg',
        };
    }
}
