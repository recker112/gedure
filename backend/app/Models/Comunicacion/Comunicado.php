<?php

namespace App\Models\Comunicacion;

use App\Enums\Comunicacion\EstadoComunicado;
use App\Enums\Comunicacion\PrioridadComunicado;
use App\Enums\Comunicacion\TipoAudiencia;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Table('comunicados')]
#[Fillable([
    'titulo',
    'cuerpo',
    'prioridad',
    'estado',
    'audiencia_tipo',
    'audiencia_config',
    'enviar_correo',
    'total_destinatarios',
    'enviados_count',
    'publicado_at',
    'creado_por',
])]
class Comunicado extends Model
{
    use SoftDeletes;

    protected function casts(): array
    {
        return [
            'prioridad' => PrioridadComunicado::class,
            'estado' => EstadoComunicado::class,
            'audiencia_tipo' => TipoAudiencia::class,
            'audiencia_config' => 'array',
            'enviar_correo' => 'boolean',
            'total_destinatarios' => 'integer',
            'enviados_count' => 'integer',
            'publicado_at' => 'datetime',
        ];
    }

    /** @return HasMany<ComunicadoLectura, $this> */
    public function lecturas(): HasMany
    {
        return $this->hasMany(ComunicadoLectura::class);
    }

    /** @return BelongsTo<User, $this> */
    public function creadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creado_por')->withTrashed();
    }
}
