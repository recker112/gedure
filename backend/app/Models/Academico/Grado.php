<?php

namespace App\Models\Academico;

use Database\Factories\Academico\GradoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Grado o año dentro de un plan de estudio (`grados`,
 * docs/fases/fase-2-academico.md §2.4).
 *
 * `orden` define la secuencia explícita de promoción (`orden + 1`) dentro del
 * plan; `es_egreso` marca el grado terminal que egresa del plantel.
 */
#[Table('grados')]
#[Fillable([
    'plan_estudio_id',
    'orden',
    'nombre',
    'nombre_corto',
    'es_egreso',
])]
class Grado extends Model
{
    /** @use HasFactory<GradoFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'orden' => 'integer',
            'es_egreso' => 'boolean',
        ];
    }

    /** @return BelongsTo<PlanEstudio, $this> */
    public function planEstudio(): BelongsTo
    {
        return $this->belongsTo(PlanEstudio::class, 'plan_estudio_id');
    }

    /**
     * Materias del pensum de este grado, ordenadas por `orden`.
     *
     * @return HasMany<PensumMateria, $this>
     */
    public function pensum(): HasMany
    {
        return $this->hasMany(PensumMateria::class, 'grado_id')
            ->orderBy('orden')
            ->orderBy('id');
    }

    /** @return HasMany<Seccion, $this> */
    public function secciones(): HasMany
    {
        return $this->hasMany(Seccion::class, 'grado_id');
    }

    /** @return HasMany<MateriaPendiente, $this> */
    public function materiasPendientesOrigen(): HasMany
    {
        return $this->hasMany(MateriaPendiente::class, 'grado_origen_id');
    }
}
