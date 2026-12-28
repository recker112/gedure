<?php

namespace App\Models\Academico;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\NivelEducativo;
use Database\Factories\Academico\PlanEstudioFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Plan de estudio del plantel (`planes_estudio`,
 * docs/fases/fase-2-academico.md §2.3).
 *
 * Agrupa Primaria (1.º–6.º grado) y las menciones dinámicas de Media Técnica
 * (Telemática, Administración, Contabilidad…, 1.º–6.º año), cada uno con su
 * código oficial del ministerio.
 */
#[Table('planes_estudio')]
#[Fillable([
    'nombre',
    'codigo_ministerio',
    'nivel',
    'escala',
    'activo',
])]
class PlanEstudio extends Model
{
    /** @use HasFactory<PlanEstudioFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'nivel' => NivelEducativo::class,
            'escala' => EscalaEvaluacion::class,
            'activo' => 'boolean',
        ];
    }

    /**
     * Grados del plan, ordenados por `orden` ascendente.
     *
     * @return HasMany<Grado, $this>
     */
    public function grados(): HasMany
    {
        return $this->hasMany(Grado::class, 'plan_estudio_id')->orderBy('orden');
    }
}
