<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\DireccionMovimiento;
use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\OrigenAbono;
use App\Enums\Finanzas\TipoMovimientoMonedero;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\DeudaAbono;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\TasaCambio;
use App\Models\User;
use App\Support\Dinero;

/**
 * Aplica automáticamente saldo disponible del monedero sobre deudas abiertas
 * del representante ordenadas por vencimiento.
 */
class AutoAplicadorDeudasMonedero
{
    public function __construct(
        private readonly LibroMayorMonedero $libroMayor,
    ) {}

    /** @return list<DeudaAbono> */
    public function aplicarBloqueado(Monedero $monedero, User $user, ?User $actor = null): array
    {
        if ($monedero->saldo_centavos <= 0) {
            return [];
        }

        $deudas = Deuda::query()
            ->where('representante_id', $user->id)
            ->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value])
            ->orderBy('fecha_vencimiento')
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        $tasaX10000 = TasaCambio::vigente('USD')?->tasa_x10000;
        $abonos = [];

        foreach ($deudas as $deuda) {
            if ($monedero->saldo_centavos <= 0) {
                break;
            }
            $pendiente = $deuda->saldoPendienteCentavos();
            if ($pendiente <= 0) {
                continue;
            }

            if ($deuda->moneda === Moneda::Ves) {
                if ($tasaX10000 === null || $tasaX10000 <= 0) {
                    continue;
                }
                $aplicarDeuda = min($pendiente, Dinero::usdAVes($monedero->saldo_centavos, $tasaX10000));
                $debitoUsd = $aplicarDeuda === $pendiente
                    ? min($monedero->saldo_centavos, Dinero::vesAUsd($aplicarDeuda, $tasaX10000))
                    : $monedero->saldo_centavos;
            } else {
                $aplicarDeuda = min($pendiente, $monedero->saldo_centavos);
                $debitoUsd = $aplicarDeuda;
            }

            if ($aplicarDeuda <= 0 || $debitoUsd <= 0) {
                continue;
            }

            $mov = $this->libroMayor->registrarMovimientoBloqueado(
                $monedero, TipoMovimientoMonedero::PagoDeuda, DireccionMovimiento::Debito, $debitoUsd,
                "Cobro automático: {$deuda->descripcion}", $actor, null, null,
                $deuda->moneda === Moneda::Ves ? $tasaX10000 : null, $deuda->id,
            );

            $nuevoPagado = $deuda->pagado_centavos + $aplicarDeuda;
            $saldada = $nuevoPagado >= $deuda->monto_centavos;
            $deuda->fill([
                'pagado_centavos' => $nuevoPagado,
                'estado' => $saldada ? EstadoDeuda::Pagada : EstadoDeuda::Parcial,
                'pagada_at' => $saldada ? now() : null,
            ])->save();

            $abonos[] = DeudaAbono::query()->create([
                'deuda_id' => $deuda->id,
                'monedero_movimiento_id' => $mov->id,
                'origen' => OrigenAbono::Monedero,
                'monto_deuda_centavos' => $aplicarDeuda,
                'moneda_recibida' => Moneda::Usd,
                'monto_recibido_centavos' => $debitoUsd,
                'tasa_bcv_x10000' => $deuda->moneda === Moneda::Ves ? $tasaX10000 : null,
                'observacion' => 'Aplicado automáticamente al acreditar saldo.',
                'registrado_por' => $actor?->id,
            ]);
        }

        return $abonos;
    }
}
