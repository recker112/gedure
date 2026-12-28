<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\EstadoMovimientoBancario;
use App\Enums\Finanzas\EstadoPagoReportado;
use App\Enums\Finanzas\TipoVerificacionPago;
use App\Enums\Usuarios\TipoActividad;
use App\Models\Finanzas\MovimientoBancario;
use App\Models\Finanzas\PagoReportado;
use App\Models\Finanzas\TasaCambio;
use App\Models\User;
use App\Notifications\Finanzas\PagoVerificadoNotification;
use App\Services\Usuarios\Bitacora;
use App\Support\Dinero;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Acreditación transaccional de un pago verificado al monedero con snapshot
 * BCV histórico, vínculo 1:1 opcional con movimiento bancario y bitácora.
 */
class PagoAcreditacionService
{
    public function __construct(
        private readonly MonederoService $monederos,
        private readonly Bitacora $bitacora,
    ) {}

    public function resolverTasaParaFecha(CarbonInterface|string $fechaPago): ?TasaCambio
    {
        $fechaIso = $fechaPago instanceof CarbonInterface ? $fechaPago->toDateString() : substr(trim($fechaPago), 0, 10);

        return TasaCambio::query()
            ->where('moneda_origen', 'USD')
            ->whereDate('fecha_valor', '<=', $fechaIso)
            ->orderByDesc('fecha_valor')
            ->orderByDesc('id')
            ->first();
    }

    public function acreditar(
        PagoReportado $pagoRef,
        TipoVerificacionPago $tipo,
        ?MovimientoBancario $movimientoRef = null,
        ?User $actor = null,
        ?bool $autoAplicarOverride = null,
        ?int $tasaBcvX10000Override = null,
        ?string $observacion = null,
    ): PagoReportado {
        return DB::transaction(function () use (
            $pagoRef, $tipo, $movimientoRef, $actor, $autoAplicarOverride, $tasaBcvX10000Override, $observacion,
        ): PagoReportado {
            /** @var PagoReportado $pago */
            $pago = PagoReportado::query()->whereKey($pagoRef->id)->lockForUpdate()->firstOrFail();
            if (! $pago->estado->admiteVerificacion()) {
                throw ValidationException::withMessages(['pago' => [__('finanzas.pago_ya_procesado')]]);
            }

            $movimiento = null;
            if ($movimientoRef !== null) {
                /** @var MovimientoBancario $movimiento */
                $movimiento = MovimientoBancario::query()->whereKey($movimientoRef->id)->lockForUpdate()->firstOrFail();
                if ($movimiento->estado !== EstadoMovimientoBancario::Disponible || $movimiento->cuenta_bancaria_id !== $pago->cuenta_bancaria_id) {
                    throw ValidationException::withMessages(['movimiento_bancario_id' => [__('finanzas.movimiento_no_disponible')]]);
                }
            }

            $tasaX10000 = $tasaBcvX10000Override ?? $this->resolverTasaParaFecha($pago->fecha_pago)?->tasa_x10000;
            if ($tasaX10000 === null || $tasaX10000 <= 0) {
                throw ValidationException::withMessages([
                    'tasa_bcv' => [__('finanzas.pago_sin_tasa_bcv', ['fecha' => $pago->fecha_pago->toDateString()])],
                ]);
            }

            $representante = User::withTrashed()->findOrFail($pago->representante_id);
            $autoAplicar = $autoAplicarOverride ?? $pago->auto_aplicar_deudas;
            $etiquetaTipo = $tipo === TipoVerificacionPago::Automatica ? 'automáticamente' : 'manualmente';
            $descripcion = "Pago verificado {$etiquetaTipo} · ref. {$pago->referencia}";
            if ($observacion !== null && trim($observacion) !== '') {
                $descripcion = mb_substr($descripcion.' ('.trim($observacion).')', 0, 255);
            }

            $resultado = $this->monederos->acreditarPagoVerificado(
                user: $representante,
                montoVesCentavos: $pago->monto_ves_centavos,
                tasaBcvX10000: $tasaX10000,
                descripcion: $descripcion,
                referencia: $pago->referencia,
                actor: $actor,
                autoAplicarDeudas: $autoAplicar,
            );

            if ($movimiento !== null) {
                $movimiento->forceFill(['estado' => EstadoMovimientoBancario::Conciliado])->save();
            }

            $pago->forceFill([
                'estado' => EstadoPagoReportado::Verificado,
                'tipo_verificacion' => $tipo,
                'movimiento_bancario_id' => $movimiento?->id,
                'monedero_movimiento_id' => $resultado['movimiento']->id,
                'tasa_bcv_x10000' => $tasaX10000,
                'monto_usd_acreditado_centavos' => $resultado['monto_usd_centavos'],
                'motivo_revision' => null,
                'verificado_por' => $actor?->id,
                'verificado_at' => now(),
            ])->save();

            $this->bitacora->registrar($representante, TipoActividad::PagoVerificado, $actor, [
                'cambio' => $tipo->value,
                'referencia' => $pago->referencia,
                'monto' => Dinero::aDecimal($pago->monto_ves_centavos),
            ]);

            if (! $representante->trashed() && ! $representante->isSuspended()) {
                $representante->notify(new PagoVerificadoNotification(
                    pagoId: $pago->id,
                    referencia: $pago->referencia,
                    montoUsd: Dinero::aDecimal($resultado['monto_usd_centavos']),
                ));
            }

            return $pago->fresh([
                'representante:id,name,username,email',
                'cuentaBancaria',
                'movimientoBancario',
                'monederoMovimiento',
                'verificadoPor:id,name,username',
            ]);
        });
    }
}
