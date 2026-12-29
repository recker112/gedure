<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\DireccionMovimiento;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\TipoMovimientoMonedero;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\MonederoMovimiento;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Validation\ValidationException;

/**
 * Operaciones atómicas sobre el libro mayor inmutable del monedero.
 */
class LibroMayorMonedero
{
    /** Creación perezosa idempotente del monedero (siempre en `USD`). */
    public function obtenerOCrear(User $user): Monedero
    {
        $existente = Monedero::query()->where('user_id', $user->id)->first();
        if ($existente !== null) {
            return $existente;
        }

        try {
            return Monedero::query()->create(['user_id' => $user->id, 'moneda' => Moneda::Usd, 'saldo_centavos' => 0]);
        } catch (QueryException) {
            return Monedero::query()->where('user_id', $user->id)->firstOrFail();
        }
    }

    public function registrarMovimientoBloqueado(
        Monedero $monedero,
        TipoMovimientoMonedero $tipo,
        DireccionMovimiento $direccion,
        int $montoCentavos,
        string $descripcion,
        ?User $actor,
        ?Moneda $monedaRecibida = null,
        ?int $montoRecibidoCentavos = null,
        ?int $tasaBcvX10000 = null,
        ?int $deudaId = null,
        ?int $contraparteUserId = null,
        ?int $transferenciaParId = null,
        ?string $referencia = null,
    ): MonederoMovimiento {
        if ($montoCentavos <= 0) {
            throw ValidationException::withMessages(['monto' => [__('finanzas.monto_invalido')]]);
        }
        $anterior = $monedero->saldo_centavos;
        if ($direccion === DireccionMovimiento::Debito && $anterior < $montoCentavos) {
            throw ValidationException::withMessages(['monto' => [__('finanzas.monedero_saldo_insuficiente')]]);
        }

        $posterior = $direccion === DireccionMovimiento::Credito ? $anterior + $montoCentavos : $anterior - $montoCentavos;
        $monedero->saldo_centavos = $posterior;
        $monedero->save();

        return MonederoMovimiento::query()->create([
            'monedero_id' => $monedero->id,
            'tipo' => $tipo,
            'direccion' => $direccion,
            'monto_centavos' => $montoCentavos,
            'saldo_anterior_centavos' => $anterior,
            'saldo_posterior_centavos' => $posterior,
            'moneda_recibida' => $monedaRecibida,
            'monto_recibido_centavos' => $montoRecibidoCentavos,
            'tasa_bcv_x10000' => $tasaBcvX10000,
            'deuda_id' => $deudaId,
            'transferencia_par_id' => $transferenciaParId,
            'contraparte_user_id' => $contraparteUserId,
            'referencia' => ($referencia !== null && trim($referencia) !== '') ? trim($referencia) : null,
            'descripcion' => $descripcion,
            'registrado_por' => $actor?->id,
        ]);
    }
}
