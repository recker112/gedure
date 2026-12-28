<?php

namespace App\Models\Finanzas;

use App\Enums\Finanzas\EstadoPagoReportado;
use App\Enums\Finanzas\MetodoPago;
use App\Enums\Finanzas\TipoVerificacionPago;
use App\Models\User;
use App\Support\Dinero;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Pago informado por un representante (`pagos_reportados`,
 * docs/fases/fase-6-pagos.md §3.5).
 */
#[Table('pagos_reportados')]
#[Fillable([
    'representante_id',
    'cuenta_bancaria_id',
    'metodo',
    'banco_origen_codigo',
    'banco_origen_nombre',
    'referencia',
    'referencia_normalizada',
    'monto_ves_centavos',
    'fecha_pago',
    'telefono_origen',
    'cedula_titular_origen',
    'observacion_representante',
    'auto_aplicar_deudas',
    'comprobante_ruta',
    'comprobante_nombre',
    'comprobante_mime',
    'estado',
    'tipo_verificacion',
    'movimiento_bancario_id',
    'monedero_movimiento_id',
    'tasa_bcv_x10000',
    'monto_usd_acreditado_centavos',
    'motivo_revision',
    'motivo_rechazo',
    'verificado_por',
    'verificado_at',
])]
class PagoReportado extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'metodo' => MetodoPago::class,
            'monto_ves_centavos' => 'integer',
            'fecha_pago' => 'date',
            'auto_aplicar_deudas' => 'boolean',
            'estado' => EstadoPagoReportado::class,
            'tipo_verificacion' => TipoVerificacionPago::class,
            'tasa_bcv_x10000' => 'integer',
            'monto_usd_acreditado_centavos' => 'integer',
            'verificado_at' => 'datetime',
        ];
    }

    public function montoVesDecimal(): string
    {
        return Dinero::aDecimal($this->monto_ves_centavos);
    }

    public function montoUsdAcreditadoDecimal(): ?string
    {
        return $this->monto_usd_acreditado_centavos !== null
            ? Dinero::aDecimal($this->monto_usd_acreditado_centavos)
            : null;
    }

    public function tasaBcvDecimal(): ?string
    {
        return $this->tasa_bcv_x10000 !== null
            ? Dinero::tasaADecimal($this->tasa_bcv_x10000)
            : null;
    }

    /** @return BelongsTo<User, $this> */
    public function representante(): BelongsTo
    {
        return $this->belongsTo(User::class, 'representante_id')->withTrashed();
    }

    /** @return BelongsTo<CuentaBancaria, $this> */
    public function cuentaBancaria(): BelongsTo
    {
        return $this->belongsTo(CuentaBancaria::class, 'cuenta_bancaria_id');
    }

    /** @return BelongsTo<MovimientoBancario, $this> */
    public function movimientoBancario(): BelongsTo
    {
        return $this->belongsTo(MovimientoBancario::class, 'movimiento_bancario_id');
    }

    /** @return BelongsTo<MonederoMovimiento, $this> */
    public function monederoMovimiento(): BelongsTo
    {
        return $this->belongsTo(MonederoMovimiento::class, 'monedero_movimiento_id');
    }

    /** @return BelongsTo<User, $this> */
    public function verificadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verificado_por')->withTrashed();
    }
}
