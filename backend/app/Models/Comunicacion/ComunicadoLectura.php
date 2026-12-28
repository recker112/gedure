<?php

namespace App\Models\Comunicacion;

use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table('comunicado_lecturas')]
#[Fillable(['comunicado_id', 'user_id', 'leido_at', 'correo_enviado_at'])]
class ComunicadoLectura extends Model
{
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'leido_at' => 'datetime',
            'correo_enviado_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Comunicado, $this> */
    public function comunicado(): BelongsTo
    {
        return $this->belongsTo(Comunicado::class);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }
}
