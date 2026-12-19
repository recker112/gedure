<?php

namespace App\Models\Finanzas;

use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\OrigenAbono;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Abono aplicado a una deuda (`deuda_abonos`, docs/fases/fase-5-finanzas.md §3.6).
 */
#[Table('deuda_abonos')]
#[Fillable([
    'deuda_id',
    'monedero_movimiento_id',
    'origen',
    'monto_deuda_centavos',
    'moneda_recibida',
    'monto_recibido_centavos',
    'tasa_bcv_x10000',
    'referencia',
    'observacion',
    'registrado_por',
    'anulado_at',
    'anulado_por',
])]
class DeudaAbono extends Model
{
    public const UPDATED_AT = null;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'origen' => OrigenAbono::class,
            'monto_deuda_centavos' => 'integer',
            'moneda_recibida' => Moneda::class,
            'monto_recibido_centavos' => 'integer',
            'tasa_bcv_x10000' => 'integer',
            'anulado_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Deuda, $this> */
    public function deuda(): BelongsTo
    {
        return $this->belongsTo(Deuda::class, 'deuda_id');
    }

    /** @return BelongsTo<MonederoMovimiento, $this> */
    public function monederoMovimiento(): BelongsTo
    {
        return $this->belongsTo(MonederoMovimiento::class, 'monedero_movimiento_id');
    }

    /** @return BelongsTo<User, $this> */
    public function registradoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registrado_por')->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function anuladoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'anulado_por')->withTrashed();
    }
}
