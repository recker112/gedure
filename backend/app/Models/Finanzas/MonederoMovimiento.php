<?php

namespace App\Models\Finanzas;

use App\Enums\Finanzas\DireccionMovimiento;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\TipoMovimientoMonedero;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Movimiento inmutable del libro mayor del monedero (`monedero_movimientos`,
 * docs/fases/fase-5-finanzas.md §3.8).
 */
#[Table('monedero_movimientos')]
#[Fillable([
    'monedero_id',
    'tipo',
    'direccion',
    'monto_centavos',
    'saldo_anterior_centavos',
    'saldo_posterior_centavos',
    'moneda_recibida',
    'monto_recibido_centavos',
    'tasa_bcv_x10000',
    'deuda_id',
    'transferencia_par_id',
    'contraparte_user_id',
    'referencia',
    'descripcion',
    'registrado_por',
])]
class MonederoMovimiento extends Model
{
    public const UPDATED_AT = null;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'tipo' => TipoMovimientoMonedero::class,
            'direccion' => DireccionMovimiento::class,
            'monto_centavos' => 'integer',
            'saldo_anterior_centavos' => 'integer',
            'saldo_posterior_centavos' => 'integer',
            'moneda_recibida' => Moneda::class,
            'monto_recibido_centavos' => 'integer',
            'tasa_bcv_x10000' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Monedero, $this> */
    public function monedero(): BelongsTo
    {
        return $this->belongsTo(Monedero::class, 'monedero_id');
    }

    /** @return BelongsTo<Deuda, $this> */
    public function deuda(): BelongsTo
    {
        return $this->belongsTo(Deuda::class, 'deuda_id');
    }

    /** @return BelongsTo<MonederoMovimiento, $this> */
    public function transferenciaPar(): BelongsTo
    {
        return $this->belongsTo(self::class, 'transferencia_par_id');
    }

    /** @return BelongsTo<User, $this> */
    public function contraparte(): BelongsTo
    {
        return $this->belongsTo(User::class, 'contraparte_user_id')->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function registradoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registrado_por')->withTrashed();
    }
}
