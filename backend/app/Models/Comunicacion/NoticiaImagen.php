<?php

namespace App\Models\Comunicacion;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table('noticia_imagenes')]
#[Fillable(['noticia_id', 'ruta', 'pie', 'orden'])]
class NoticiaImagen extends Model
{
    protected function casts(): array
    {
        return [
            'orden' => 'integer',
        ];
    }

    /** @return BelongsTo<Noticia, $this> */
    public function noticia(): BelongsTo
    {
        return $this->belongsTo(Noticia::class);
    }
}
