<?php

namespace App\Models\Finanzas;

use App\Enums\Academico\NivelEducativo;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\TipoConcepto;
use App\Models\Academico\PlanEstudio;
use App\Support\Dinero;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Catálogo de conceptos de cobro y tarifas (`conceptos_cobro`,
 * docs/fases/fase-5-finanzas.md §3.3).
 */
#[Table('conceptos_cobro')]
#[Fillable([
    'nombre',
    'tipo',
    'moneda',
    'monto_centavos',
    'aplica_becados',
    'nivel',
    'plan_estudio_id',
    'activo',
])]
class ConceptoCobro extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'tipo' => TipoConcepto::class,
            'moneda' => Moneda::class,
            'monto_centavos' => 'integer',
            'aplica_becados' => 'boolean',
            'nivel' => NivelEducativo::class,
            'activo' => 'boolean',
        ];
    }

    public function montoDecimal(): string
    {
        return Dinero::aDecimal($this->monto_centavos);
    }

    /** @return BelongsTo<PlanEstudio, $this> */
    public function planEstudio(): BelongsTo
    {
        return $this->belongsTo(PlanEstudio::class, 'plan_estudio_id');
    }

    /** @return HasMany<Deuda, $this> */
    public function deudas(): HasMany
    {
        return $this->hasMany(Deuda::class, 'concepto_id');
    }

    /** @param Builder<ConceptoCobro> $query */
    #[Scope]
    protected function activos(Builder $query): void
    {
        $query->where('activo', true);
    }

    /** @param Builder<ConceptoCobro> $query */
    #[Scope]
    protected function buscar(Builder $query, string $q): void
    {
        $texto = trim($q);
        if ($texto === '') {
            return;
        }

        $like = '%'.addcslashes($texto, '\\%_').'%';
        $query->where('nombre', 'like', $like);
    }
}
