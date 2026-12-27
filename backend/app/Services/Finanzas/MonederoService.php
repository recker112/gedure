<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\DireccionMovimiento;
use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\OrigenAbono;
use App\Enums\Finanzas\TipoMovimientoMonedero;
use App\Enums\Usuarios\TipoActividad;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\DeudaAbono;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\MonederoMovimiento;
use App\Models\Finanzas\TasaCambio;
use App\Models\User;
use App\Services\Usuarios\Bitacora;
use App\Support\Dinero;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Libro mayor inmutable de monederos (crédito escolar en USD referencial,
 * docs/fases/fase-5-finanzas.md §3.7, §3.8 y §4.4).
 */
class MonederoService
{
    public function __construct(private readonly Bitacora $bitacora) {}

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

    /**
     * @param  array<string, mixed>  $filtros
     * @return LengthAwarePaginator<int, User>
     */
    public function listar(array $filtros = [], int $perPage = 25): LengthAwarePaginator
    {
        $query = User::query()
            ->select('users.*')
            ->leftJoin('monederos', 'monederos.user_id', '=', 'users.id')
            ->with(['monedero', 'roles:id,name'])
            ->orderByRaw('COALESCE(monederos.saldo_centavos, 0) DESC')
            ->orderBy('users.name');

        if (! empty($filtros['search']) && is_string($filtros['search']) && ($texto = trim($filtros['search'])) !== '') {
            $like = '%'.addcslashes($texto, '\\%_').'%';
            $query->where(fn ($w) => $w->where('users.name', 'like', $like)->orWhere('users.username', 'like', $like)->orWhere('users.email', 'like', $like));
        }

        if (array_key_exists('con_saldo', $filtros) && $filtros['con_saldo'] !== null && $filtros['con_saldo'] !== '') {
            $conSaldo = filter_var($filtros['con_saldo'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($conSaldo === true) {
                $query->where('monederos.saldo_centavos', '>', 0);
            } elseif ($conSaldo === false) {
                $query->whereRaw('COALESCE(monederos.saldo_centavos, 0) = 0');
            }
        }

        return $query->paginate($perPage);
    }

    /**
     * Detalle de solo lectura: no crea fila de monedero en GET si no existe.
     *
     * @param  array<string, mixed>  $filtros
     * @return array{saldo_centavos: int, tasa_vigente: ?TasaCambio, equivalente_ves_centavos: ?int, movimientos: LengthAwarePaginator<int, MonederoMovimiento>}
     */
    public function consultarDetalle(User $user, array $filtros = [], int $perPage = 25): array
    {
        $monedero = Monedero::query()->where('user_id', $user->id)->first();
        $saldoCentavos = $monedero?->saldo_centavos ?? 0;
        $tasaVigente = TasaCambio::vigente('USD');

        $query = MonederoMovimiento::query()
            ->with(['contraparte:id,name,username', 'registradoPor:id,name,username', 'deuda:id,descripcion,tipo,mes_correspondiente'])
            ->orderByDesc('id');

        $monedero === null ? $query->whereRaw('1 = 0') : $query->where('monedero_id', $monedero->id);

        if (! empty($filtros['tipo']) && ($tipo = TipoMovimientoMonedero::tryFrom((string) $filtros['tipo'])) !== null) {
            $query->where('tipo', $tipo->value);
        }
        if (! empty($filtros['direccion']) && ($dir = DireccionMovimiento::tryFrom((string) $filtros['direccion'])) !== null) {
            $query->where('direccion', $dir->value);
        }

        return [
            'saldo_centavos' => $saldoCentavos,
            'tasa_vigente' => $tasaVigente,
            'equivalente_ves_centavos' => $tasaVigente !== null ? Dinero::usdAVes($saldoCentavos, $tasaVigente->tasa_x10000) : null,
            'movimientos' => $query->paginate($perPage),
        ];
    }

    /** @return array{monedero: Monedero, movimiento: MonederoMovimiento, abonos_aplicados: list<DeudaAbono>} */
    public function ajustarManual(
        User $user,
        DireccionMovimiento $direccion,
        ?string $montoUsdDecimal,
        Moneda $monedaRecibida,
        ?string $montoRecibidoDecimal,
        ?string $tasaBcvDecimal,
        string $descripcion,
        User $actor,
        ?string $referencia = null,
        bool $autoAplicarDeudas = false,
    ): array {
        if ($user->trashed()) {
            throw ValidationException::withMessages(['user_id' => [__('finanzas.monedero_cuenta_inactiva')]]);
        }

        [$montoUsd, $monedaSnap, $montoRecibido, $tasaX10000] = $this->resolverMontosAjuste(
            $direccion, $montoUsdDecimal, $monedaRecibida, $montoRecibidoDecimal, $tasaBcvDecimal,
        );
        $monederoRef = $this->obtenerOCrear($user);

        return DB::transaction(function () use (
            $monederoRef, $user, $direccion, $montoUsd, $monedaSnap, $montoRecibido, $tasaX10000, $descripcion, $actor, $referencia, $autoAplicarDeudas,
        ): array {
            $monedero = Monedero::query()->whereKey($monederoRef->id)->lockForUpdate()->firstOrFail();
            $tipo = $direccion === DireccionMovimiento::Credito ? TipoMovimientoMonedero::CreditoManual : TipoMovimientoMonedero::DebitoManual;
            $movimiento = $this->registrarMovimientoBloqueado(
                $monedero, $tipo, $direccion, $montoUsd, trim($descripcion), $actor,
                $monedaSnap, $montoRecibido, $tasaX10000, null, null, null, $referencia,
            );

            $this->bitacora->registrar($user, TipoActividad::MonederoAjustado, $actor, [
                'cambio' => $direccion->value,
                'monto' => Dinero::aDecimal($montoUsd),
                'moneda_recibida' => $monedaSnap?->value,
                'tasa_bcv' => $tasaX10000 !== null ? Dinero::tasaADecimal($tasaX10000) : null,
            ]);

            $abonos = ($autoAplicarDeudas && $direccion === DireccionMovimiento::Credito)
                ? $this->autoAplicarDeudasBloqueado($monedero, $user, $actor)
                : [];

            return [
                'monedero' => $monedero->fresh(),
                'movimiento' => $movimiento->load(['contraparte:id,name,username', 'registradoPor:id,name,username']),
                'abonos_aplicados' => $abonos,
            ];
        });
    }

    /**
     * Acredita un pago bancario verificado en bolívares al monedero (crédito
     * escolar en USD) conservando el snapshot inmutable de Bs. y tasa BCV.
     *
     * @return array{monedero: Monedero, movimiento: MonederoMovimiento, monto_usd_centavos: int, abonos_aplicados: list<DeudaAbono>}
     */
    public function acreditarPagoVerificado(
        User $user,
        int $montoVesCentavos,
        int $tasaBcvX10000,
        string $descripcion,
        ?string $referencia = null,
        ?User $actor = null,
        bool $autoAplicarDeudas = false,
    ): array {
        if ($montoVesCentavos <= 0) {
            throw ValidationException::withMessages(['monto' => [__('finanzas.pago_monto_invalido')]]);
        }
        if ($tasaBcvX10000 <= 0) {
            throw ValidationException::withMessages(['tasa_bcv' => [__('finanzas.pago_tasa_requerida')]]);
        }

        $montoUsd = Dinero::vesAUsd($montoVesCentavos, $tasaBcvX10000);
        if ($montoUsd <= 0) {
            throw ValidationException::withMessages(['monto' => [__('finanzas.monto_invalido')]]);
        }

        $monederoRef = $this->obtenerOCrear($user);

        return DB::transaction(function () use (
            $monederoRef, $user, $montoVesCentavos, $tasaBcvX10000, $montoUsd, $descripcion, $referencia, $actor, $autoAplicarDeudas,
        ): array {
            $monedero = Monedero::query()->whereKey($monederoRef->id)->lockForUpdate()->firstOrFail();
            $movimiento = $this->registrarMovimientoBloqueado(
                $monedero,
                TipoMovimientoMonedero::PagoVerificado,
                DireccionMovimiento::Credito,
                $montoUsd,
                trim($descripcion),
                $actor,
                Moneda::Ves,
                $montoVesCentavos,
                $tasaBcvX10000,
                null,
                null,
                null,
                $referencia,
            );

            $abonos = $autoAplicarDeudas
                ? $this->autoAplicarDeudasBloqueado($monedero, $user, $actor)
                : [];

            return [
                'monedero' => $monedero->fresh(),
                'movimiento' => $movimiento->load(['contraparte:id,name,username', 'registradoPor:id,name,username']),
                'monto_usd_centavos' => $montoUsd,
                'abonos_aplicados' => $abonos,
            ];
        });
    }

    /** Debita del monedero para pagar una deuda (invocable dentro o fuera de transacción). */
    public function debitarParaDeuda(
        User $usuario,
        Deuda $deuda,
        int $montoUsdCentavos,
        ?User $actor = null,
        ?int $tasaBcvX10000 = null,
        ?string $descripcion = null,
    ): MonederoMovimiento {
        $monederoRef = $this->obtenerOCrear($usuario);

        return DB::transaction(function () use ($monederoRef, $deuda, $montoUsdCentavos, $actor, $tasaBcvX10000, $descripcion): MonederoMovimiento {
            $monedero = Monedero::query()->whereKey($monederoRef->id)->lockForUpdate()->firstOrFail();

            return $this->registrarMovimientoBloqueado(
                $monedero, TipoMovimientoMonedero::PagoDeuda, DireccionMovimiento::Debito, $montoUsdCentavos,
                $descripcion ?? "Pago de deuda: {$deuda->descripcion}", $actor, null, null, $tasaBcvX10000, $deuda->id,
            );
        });
    }

    /** Reversa un abono hecho con monedero al anular una deuda. */
    public function acreditarReversoDeuda(User $usuario, Deuda $deuda, int $montoUsdCentavos, ?User $actor, string $descripcion): MonederoMovimiento
    {
        $monederoRef = $this->obtenerOCrear($usuario);

        return DB::transaction(function () use ($monederoRef, $deuda, $montoUsdCentavos, $actor, $descripcion): MonederoMovimiento {
            $monedero = Monedero::query()->whereKey($monederoRef->id)->lockForUpdate()->firstOrFail();

            return $this->registrarMovimientoBloqueado(
                $monedero, TipoMovimientoMonedero::ReversoPagoDeuda, DireccionMovimiento::Credito, $montoUsdCentavos,
                $descripcion, $actor, null, null, null, $deuda->id,
            );
        });
    }

    /**
     * Transferencia entre dos cuentas con bloqueo pesimista ordenado por `id`.
     *
     * @return array{origen: Monedero, destino: Monedero, salida: MonederoMovimiento, entrada: MonederoMovimiento}
     */
    public function transferir(User $origen, User $destino, int $montoUsdCentavos, User $actor, ?string $descripcion = null): array
    {
        if ($origen->id === $destino->id) {
            throw ValidationException::withMessages(['destino_user_id' => [__('finanzas.monedero_misma_cuenta')]]);
        }
        if ($origen->trashed() || $origen->isSuspended() || $destino->trashed() || $destino->isSuspended()) {
            throw ValidationException::withMessages(['destino_user_id' => [__('finanzas.monedero_cuenta_inactiva')]]);
        }
        if ($montoUsdCentavos <= 0) {
            throw ValidationException::withMessages(['monto' => [__('finanzas.monto_invalido')]]);
        }

        $refOrigen = $this->obtenerOCrear($origen);
        $refDestino = $this->obtenerOCrear($destino);
        $texto = ($descripcion !== null && trim($descripcion) !== '') ? trim($descripcion) : 'Transferencia de saldo entre cuentas';

        return DB::transaction(function () use ($refOrigen, $refDestino, $origen, $destino, $montoUsdCentavos, $actor, $texto): array {
            $bloqueados = Monedero::query()->whereIn('id', [$refOrigen->id, $refDestino->id])->orderBy('id')->lockForUpdate()->get()->keyBy('id');
            $monOrigen = $bloqueados->get($refOrigen->id);
            $monDestino = $bloqueados->get($refDestino->id);

            $salida = $this->registrarMovimientoBloqueado(
                $monOrigen, TipoMovimientoMonedero::TransferenciaSalida, DireccionMovimiento::Debito,
                $montoUsdCentavos, $texto, $actor, null, null, null, null, $destino->id,
            );
            $entrada = $this->registrarMovimientoBloqueado(
                $monDestino, TipoMovimientoMonedero::TransferenciaEntrada, DireccionMovimiento::Credito,
                $montoUsdCentavos, $texto, $actor, null, null, null, null, $origen->id, $salida->id,
            );
            $salida->forceFill(['transferencia_par_id' => $entrada->id])->save();

            $montoTexto = Dinero::aDecimal($montoUsdCentavos);
            $this->bitacora->registrar($origen, TipoActividad::MonederoTransferencia, $actor, ['cambio' => 'salida', 'monto' => $montoTexto, 'contraparte' => $destino->name]);
            $this->bitacora->registrar($destino, TipoActividad::MonederoTransferencia, $actor, ['cambio' => 'entrada', 'monto' => $montoTexto, 'contraparte' => $origen->name]);

            return [
                'origen' => $monOrigen->fresh(),
                'destino' => $monDestino->fresh(),
                'salida' => $salida->fresh(['contraparte:id,name,username', 'registradoPor:id,name,username']),
                'entrada' => $entrada->fresh(['contraparte:id,name,username', 'registradoPor:id,name,username']),
            ];
        });
    }

    /** @return array{0: int, 1: ?Moneda, 2: ?int, 3: ?int} */
    private function resolverMontosAjuste(DireccionMovimiento $direccion, ?string $montoUsdDecimal, Moneda $monedaRecibida, ?string $montoRecibidoDecimal, ?string $tasaBcvDecimal): array
    {
        if ($direccion === DireccionMovimiento::Debito) {
            if ($monedaRecibida !== Moneda::Usd) {
                throw ValidationException::withMessages(['moneda_recibida' => [__('finanzas.monedero_ajuste_ves_invalido')]]);
            }
            $centavos = $this->parsearMontoPositivo($montoUsdDecimal);

            return [$centavos, null, null, null];
        }

        $tasaX10000 = ($tasaBcvDecimal !== null && $tasaBcvDecimal !== '')
            ? Dinero::tasaDesdeDecimal($tasaBcvDecimal)
            : TasaCambio::vigente('USD')?->tasa_x10000;

        if ($monedaRecibida === Moneda::Ves) {
            if ($tasaX10000 === null || $tasaX10000 <= 0) {
                throw ValidationException::withMessages(['tasa_bcv' => [__('finanzas.monedero_tasa_requerida')]]);
            }
            if ($montoRecibidoDecimal !== null && $montoRecibidoDecimal !== '') {
                $recibido = $this->parsearMontoPositivo($montoRecibidoDecimal);
                $usd = Dinero::vesAUsd($recibido, $tasaX10000);
            } else {
                $usd = $this->parsearMontoPositivo($montoUsdDecimal);
                $recibido = Dinero::usdAVes($usd, $tasaX10000);
            }
            if ($usd <= 0 || $recibido <= 0) {
                throw ValidationException::withMessages(['monto' => [__('finanzas.monto_invalido')]]);
            }

            return [$usd, Moneda::Ves, $recibido, $tasaX10000];
        }

        $usd = $this->parsearMontoPositivo(($montoUsdDecimal !== null && $montoUsdDecimal !== '') ? $montoUsdDecimal : $montoRecibidoDecimal);

        return [$usd, Moneda::Usd, $usd, $tasaX10000];
    }

    private function parsearMontoPositivo(?string $decimal): int
    {
        if ($decimal === null || $decimal === '') {
            throw ValidationException::withMessages(['monto' => [__('finanzas.monedero_monto_requerido')]]);
        }
        $centavos = Dinero::desdeDecimal($decimal);
        if ($centavos <= 0) {
            throw ValidationException::withMessages(['monto' => [__('finanzas.monto_invalido')]]);
        }

        return $centavos;
    }

    private function registrarMovimientoBloqueado(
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

    /** @return list<DeudaAbono> */
    private function autoAplicarDeudasBloqueado(Monedero $monedero, User $user, ?User $actor = null): array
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

            $mov = $this->registrarMovimientoBloqueado(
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
