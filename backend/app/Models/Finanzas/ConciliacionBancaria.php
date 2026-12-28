<?php

namespace App\Models\Finanzas;

use App\Enums\Finanzas\EstadoConciliacion;
use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Carga y ejecución de conciliación de un estado de cuenta bancario
 * (`conciliaciones_bancarias`, docs/fases/fase-6-pagos.md §3.3).
 */
#[Table('conciliaciones_bancarias')]
#[Fillable([
    'cuenta_bancaria_id',
    'formato',
    'archivo_nombre',
    'archivo_ruta',
    'archivo_hash',
    'estado',
    'total_filas',
    'movimientos_nuevos',
    'movimientos_duplicados',
    'pagos_conciliados',
    'pagos_ambiguos',
    'filas_invalidas',
    'detalle_incidencias',
    'subido_por',
    'completado_at',
    'error',
])]
class ConciliacionBancaria extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'formato' => FormatoEstadoCuenta::class,
            'estado' => EstadoConciliacion::class,
            'total_filas' => 'integer',
            'movimientos_nuevos' => 'integer',
            'movimientos_duplicados' => 'integer',
            'pagos_conciliados' => 'integer',
            'pagos_ambiguos' => 'integer',
            'filas_invalidas' => 'integer',
            'detalle_incidencias' => 'array',
            'completado_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<CuentaBancaria, $this> */
    public function cuentaBancaria(): BelongsTo
    {
        return $this->belongsTo(CuentaBancaria::class, 'cuenta_bancaria_id');
    }

    /** @return BelongsTo<User, $this> */
    public function subidoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'subido_por')->withTrashed();
    }

    /** @return HasMany<MovimientoBancario, $this> */
    public function movimientos(): HasMany
    {
        return $this->hasMany(MovimientoBancario::class, 'conciliacion_id');
    }
}
