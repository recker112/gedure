<?php

namespace App\Models\Preseleccion;

use App\Models\Academico\Grado;
use Database\Factories\Preseleccion\ConvocatoriaCupoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Grado habilitado y cupo opcional dentro de una convocatoria de preselección
 * (`convocatoria_cupos`, docs/fases/fase-8-preseleccion.md §3.2).
 */
#[Table('convocatoria_cupos')]
#[Fillable([
    'convocatoria_id',
    'grado_id',
    'cupos',
    'activo',
])]
class ConvocatoriaCupo extends Model
{
    /** @use HasFactory<ConvocatoriaCupoFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'cupos' => 'integer',
            'activo' => 'boolean',
        ];
    }

    /** @return BelongsTo<Convocatoria, $this> */
    public function convocatoria(): BelongsTo
    {
        return $this->belongsTo(Convocatoria::class, 'convocatoria_id');
    }

    /** @return BelongsTo<Grado, $this> */
    public function grado(): BelongsTo
    {
        return $this->belongsTo(Grado::class, 'grado_id');
    }
}
