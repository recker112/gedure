<?php

namespace App\Models\Finanzas;

use App\Enums\Finanzas\Moneda;
use App\Models\User;
use App\Support\Dinero;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Monedero de crédito escolar en USD referencial (`monederos`,
 * docs/fases/fase-5-finanzas.md §3.7).
 */
#[Table('monederos')]
#[Fillable([
    'user_id',
    'moneda',
    'saldo_centavos',
])]
class Monedero extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'moneda' => Moneda::class,
            'saldo_centavos' => 'integer',
        ];
    }

    public function saldoDecimal(): string
    {
        return Dinero::aDecimal($this->saldo_centavos);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id')->withTrashed();
    }

    /** @return HasMany<MonederoMovimiento, $this> */
    public function movimientos(): HasMany
    {
        return $this->hasMany(MonederoMovimiento::class, 'monedero_id')->orderByDesc('id');
    }
}
