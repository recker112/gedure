<?php

namespace App\Models\Usuarios;

use App\Enums\Usuarios\EstadoFilaImportacion;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Fila individual de una importación (`importacion_filas`,
 * docs/fases/fase-1-usuarios.md §2.6).
 */
#[Table('importacion_filas')]
#[Fillable([
    'importacion_id',
    'numero',
    'datos',
    'estado',
    'errores',
    'resultado',
])]
class ImportacionFila extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'numero' => 'integer',
            'datos' => 'array',
            'estado' => EstadoFilaImportacion::class,
            'errores' => 'array',
            'resultado' => 'array',
        ];
    }

    /** @return BelongsTo<Importacion, $this> */
    public function importacion(): BelongsTo
    {
        return $this->belongsTo(Importacion::class);
    }
}
