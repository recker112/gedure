<?php

namespace App\Models\Comunicacion;

use App\Enums\Comunicacion\CategoriaSoporte;
use App\Enums\Comunicacion\EstadoSoporte;
use App\Enums\Comunicacion\OrigenSoporte;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table('reportes_soporte')]
#[Fillable([
    'codigo',
    'origen',
    'categoria',
    'asunto',
    'mensaje',
    'ruta_origen',
    'user_agent',
    'user_id',
    'nombre_contacto',
    'email_contacto',
    'telefono_contacto',
    'estado',
    'respuesta',
    'atendido_por',
    'respondido_at',
])]
class ReporteSoporte extends Model
{
    protected function casts(): array
    {
        return [
            'origen' => OrigenSoporte::class,
            'categoria' => CategoriaSoporte::class,
            'estado' => EstadoSoporte::class,
            'respondido_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function atendidoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'atendido_por')->withTrashed();
    }
}
