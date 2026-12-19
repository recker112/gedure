<?php

namespace App\Models\Finanzas;

use App\Enums\Finanzas\EstadoLoteFinanza;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\OrigenLoteFinanza;
use App\Enums\Finanzas\TipoConcepto;
use App\Models\Academico\PeriodoEscolar;
use App\Models\User;
use App\Support\Dinero;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Lote masivo de generación de deudas (`deuda_lotes`,
 * docs/fases/fase-5-finanzas.md §3.4).
 */
#[Table('deuda_lotes')]
#[Fillable([
    'periodo_escolar_id',
    'concepto_id',
    'origen',
    'tipo',
    'descripcion',
    'mes_correspondiente',
    'moneda',
    'monto_centavos',
    'fecha_emision',
    'fecha_vencimiento',
    'alcance',
    'estado',
    'total_objetivo',
    'creadas',
    'omitidas',
    'fallidas',
    'detalle_incidencias',
    'solicitado_por',
    'completado_at',
    'error',
])]
class DeudaLote extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'origen' => OrigenLoteFinanza::class,
            'tipo' => TipoConcepto::class,
            'moneda' => Moneda::class,
            'monto_centavos' => 'integer',
            'fecha_emision' => 'date',
            'fecha_vencimiento' => 'date',
            'alcance' => 'array',
            'estado' => EstadoLoteFinanza::class,
            'total_objetivo' => 'integer',
            'creadas' => 'integer',
            'omitidas' => 'integer',
            'fallidas' => 'integer',
            'detalle_incidencias' => 'array',
            'completado_at' => 'datetime',
        ];
    }

    public function montoDecimal(): string
    {
        return Dinero::aDecimal($this->monto_centavos);
    }

    /** @return BelongsTo<PeriodoEscolar, $this> */
    public function periodoEscolar(): BelongsTo
    {
        return $this->belongsTo(PeriodoEscolar::class, 'periodo_escolar_id');
    }

    /** @return BelongsTo<ConceptoCobro, $this> */
    public function concepto(): BelongsTo
    {
        return $this->belongsTo(ConceptoCobro::class, 'concepto_id');
    }

    /** @return BelongsTo<User, $this> */
    public function solicitadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'solicitado_por')->withTrashed();
    }

    /** @return HasMany<Deuda, $this> */
    public function deudas(): HasMany
    {
        return $this->hasMany(Deuda::class, 'lote_id');
    }
}
