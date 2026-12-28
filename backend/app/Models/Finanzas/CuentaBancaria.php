<?php

namespace App\Models\Finanzas;

use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Enums\Finanzas\TipoCuentaBancaria;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Cuenta bancaria receptora del plantel (`cuentas_bancarias`,
 * docs/fases/fase-6-pagos.md §3.2).
 */
#[Table('cuentas_bancarias')]
#[Fillable([
    'banco_codigo',
    'banco_nombre',
    'titular',
    'rif_titular',
    'numero_cuenta',
    'tipo_cuenta',
    'acepta_transferencia',
    'acepta_pago_movil',
    'pago_movil_telefono',
    'pago_movil_documento',
    'parser_formato',
    'parser_config',
    'activa',
    'instrucciones',
])]
class CuentaBancaria extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'tipo_cuenta' => TipoCuentaBancaria::class,
            'acepta_transferencia' => 'boolean',
            'acepta_pago_movil' => 'boolean',
            'parser_formato' => FormatoEstadoCuenta::class,
            'parser_config' => 'array',
            'activa' => 'boolean',
        ];
    }

    /** @return HasMany<ConciliacionBancaria, $this> */
    public function conciliaciones(): HasMany
    {
        return $this->hasMany(ConciliacionBancaria::class, 'cuenta_bancaria_id');
    }

    /** @return HasMany<MovimientoBancario, $this> */
    public function movimientos(): HasMany
    {
        return $this->hasMany(MovimientoBancario::class, 'cuenta_bancaria_id');
    }

    /** @return HasMany<PagoReportado, $this> */
    public function pagosReportados(): HasMany
    {
        return $this->hasMany(PagoReportado::class, 'cuenta_bancaria_id');
    }
}
