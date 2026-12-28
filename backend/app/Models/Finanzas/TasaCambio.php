<?php

namespace App\Models\Finanzas;

use App\Enums\Finanzas\OrigenTasaCambio;
use App\Models\User;
use App\Support\Dinero;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Tasa de cambio oficial diaria (`tasas_cambio`, docs/fases/fase-5-finanzas.md §3.2).
 */
#[Table('tasas_cambio')]
#[Fillable([
    'moneda_origen',
    'tasa_x10000',
    'fecha_valor',
    'origen',
    'registrada_por',
    'observacion',
])]
class TasaCambio extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'tasa_x10000' => 'integer',
            'fecha_valor' => 'date',
            'origen' => OrigenTasaCambio::class,
        ];
    }

    /** Devuelve la tasa vigente más reciente por `fecha_valor`. */
    public static function vigente(string $moneda = 'USD'): ?self
    {
        return static::query()
            ->where('moneda_origen', strtoupper($moneda))
            ->orderByDesc('fecha_valor')
            ->orderByDesc('id')
            ->first();
    }

    public function tasaDecimal(): string
    {
        return Dinero::tasaADecimal($this->tasa_x10000);
    }

    /** @return BelongsTo<User, $this> */
    public function registradaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registrada_por')->withTrashed();
    }
}
