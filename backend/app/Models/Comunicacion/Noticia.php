<?php

namespace App\Models\Comunicacion;

use App\Enums\Comunicacion\CategoriaNoticia;
use App\Enums\Comunicacion\EstadoPublicacion;
use App\Enums\Comunicacion\VisibilidadNoticia;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Table('noticias')]
#[Fillable([
    'titulo',
    'slug',
    'categoria',
    'visibilidad',
    'estado',
    'extracto',
    'contenido',
    'portada_ruta',
    'destacada',
    'publicada_at',
    'creado_por',
    'actualizado_por',
])]
class Noticia extends Model
{
    use SoftDeletes;

    protected function casts(): array
    {
        return [
            'categoria' => CategoriaNoticia::class,
            'visibilidad' => VisibilidadNoticia::class,
            'estado' => EstadoPublicacion::class,
            'destacada' => 'boolean',
            'publicada_at' => 'datetime',
        ];
    }

    /** @param Builder<self> $query */
    #[Scope]
    protected function publicadas(Builder $query): void
    {
        $query->where('estado', EstadoPublicacion::Publicada->value);
    }

    /** @param Builder<self> $query */
    #[Scope]
    protected function publicas(Builder $query): void
    {
        $query->where('visibilidad', VisibilidadNoticia::Publica->value);
    }

    /** @return HasMany<NoticiaImagen, $this> */
    public function imagenes(): HasMany
    {
        return $this->hasMany(NoticiaImagen::class)->orderBy('orden')->orderBy('id');
    }

    /** @return BelongsTo<User, $this> */
    public function creadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creado_por')->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function actualizadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actualizado_por')->withTrashed();
    }
}
