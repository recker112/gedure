<?php

namespace App\Models\Finanzas;

use App\Enums\Finanzas\EstadoMovimientoBancario;
use App\Support\Dinero;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * Crédito bancario importado de un estado de cuenta
 * (`movimientos_bancarios`, docs/fases/fase-6-pagos.md §3.4).
 */
#[Table('movimientos_bancarios')]
#[Fillable([
    'cuenta_bancaria_id',
    'conciliacion_id',
    'fecha_movimiento',
    'referencia',
    'referencia_normalizada',
    'referencia_secundaria',
    'referencia_secundaria_normalizada',
    'banco_origen_codigo',
    'monto_ves_centavos',
    'descripcion',
    'hash_deduplicacion',
    'estado',
    'motivo_ignorado',
])]
class MovimientoBancario extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'fecha_movimiento' => 'date',
            'monto_ves_centavos' => 'integer',
            'estado' => EstadoMovimientoBancario::class,
        ];
    }

    public function montoVesDecimal(): string
    {
        return Dinero::aDecimal($this->monto_ves_centavos);
    }

    /** @return BelongsTo<CuentaBancaria, $this> */
    public function cuentaBancaria(): BelongsTo
    {
        return $this->belongsTo(CuentaBancaria::class, 'cuenta_bancaria_id');
    }

    /** @return BelongsTo<ConciliacionBancaria, $this> */
    public function conciliacion(): BelongsTo
    {
        return $this->belongsTo(ConciliacionBancaria::class, 'conciliacion_id');
    }

    /** @return HasOne<PagoReportado, $this> */
    public function pagoReportado(): HasOne
    {
        return $this->hasOne(PagoReportado::class, 'movimiento_bancario_id');
    }
}
