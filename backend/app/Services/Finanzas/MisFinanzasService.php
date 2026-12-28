<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\OrigenAbono;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\DeudaAbono;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\TasaCambio;
use App\Models\User;
use App\Support\Dinero;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Exceptions\HttpResponseException;

/**
 * Autoservicio financiero del representante (`GET/POST /api/v1/mis-finanzas`,
 * docs/fases/fase-5-finanzas.md §6.2).
 */
class MisFinanzasService
{
    public function __construct(
        private readonly DeudaService $deudas,
        private readonly MonederoService $monederos,
        private readonly MorosidadService $morosidad,
    ) {}

    /** @return array<string, mixed> */
    public function resumen(User $user): array
    {
        $config = ConfiguracionFinanzas::actual();
        $tasa = TasaCambio::vigente('USD');
        $saldoCentavos = (int) (Monedero::query()->where('user_id', $user->id)->value('saldo_centavos') ?? 0);

        $tz = (string) config('app.school_timezone', 'America/Caracas');
        $limiteVencida = CarbonImmutable::now($tz)->startOfDay()->subDays(max(0, $config->dias_gracia_mora))->toDateString();

        $abiertas = Deuda::query()
            ->where('representante_id', $user->id)
            ->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value])
            ->get(['moneda', 'monto_centavos', 'pagado_centavos', 'fecha_vencimiento']);

        $pendiente = ['USD' => 0, 'VES' => 0];
        $vencido = ['USD' => 0, 'VES' => 0];
        $vencidasCount = 0;

        foreach ($abiertas as $d) {
            $saldo = max(0, $d->monto_centavos - $d->pagado_centavos);
            $pendiente[$d->moneda->value] += $saldo;
            if ($d->fecha_vencimiento->toDateString() < $limiteVencida) {
                $vencido[$d->moneda->value] += $saldo;
                $vencidasCount++;
            }
        }

        $estudiantes = $user->estudiantes()->get(['estudiantes.id', 'estudiantes.nombres', 'estudiantes.apellidos', 'estudiantes.cedula', 'estudiantes.nacionalidad']);
        $bloqueadosMap = $this->morosidad->bloqueadosParaEstudiantes($estudiantes->pluck('id')->all(), $config);
        $estudiantesBloqueados = [];

        foreach ($estudiantes as $est) {
            if ($bloqueadosMap[$est->id] ?? false) {
                $estudiantesBloqueados[] = [
                    'id' => $est->id,
                    'nombre' => $est->nombreCompleto(),
                    'cedula' => $est->nacionalidad->value.'-'.$est->cedula,
                ];
            }
        }

        return [
            'moneda_monedero' => 'USD',
            'saldo_centavos' => $saldoCentavos,
            'saldo' => Dinero::aDecimal($saldoCentavos),
            'equivalente_ves_centavos' => $tasa !== null ? Dinero::usdAVes($saldoCentavos, $tasa->tasa_x10000) : null,
            'equivalente_ves' => $tasa !== null ? Dinero::aDecimal(Dinero::usdAVes($saldoCentavos, $tasa->tasa_x10000)) : null,
            'pendiente_usd_centavos' => $pendiente['USD'],
            'pendiente_usd' => Dinero::aDecimal($pendiente['USD']),
            'pendiente_ves_centavos' => $pendiente['VES'],
            'pendiente_ves' => Dinero::aDecimal($pendiente['VES']),
            'vencido_usd_centavos' => $vencido['USD'],
            'vencido_usd' => Dinero::aDecimal($vencido['USD']),
            'vencido_ves_centavos' => $vencido['VES'],
            'vencido_ves' => Dinero::aDecimal($vencido['VES']),
            'deudas_abiertas_count' => $abiertas->count(),
            'deudas_vencidas_count' => $vencidasCount,
            'dias_gracia_mora' => $config->dias_gracia_mora,
            'permitir_transferencia_monedero' => $config->permitir_transferencia_monedero,
            'tasa_vigente' => $tasa !== null ? [
                'tasa_x10000' => $tasa->tasa_x10000,
                'tasa' => $tasa->tasaDecimal(),
                'fecha_valor' => $tasa->fecha_valor->toDateString(),
            ] : null,
            'estudiantes' => $estudiantes->map(fn ($est) => [
                'id' => $est->id,
                'nombre' => $est->nombreCompleto(),
                'cedula' => $est->nacionalidad->value.'-'.$est->cedula,
            ])->values()->all(),
            'estudiantes_bloqueados' => $estudiantesBloqueados,
        ];
    }

    /**
     * @param  array<string, mixed>  $filtros
     * @return LengthAwarePaginator<int, Deuda>
     */
    public function deudas(User $user, array $filtros = [], int $perPage = 25): LengthAwarePaginator
    {
        return $this->deudas->listar([
            ...$filtros,
            'representante_id' => $user->id,
        ], $perPage);
    }

    /** @return array{deuda: Deuda, abono: DeudaAbono} */
    public function pagarDeuda(User $user, int $deudaId, string $montoDecimal): array
    {
        $deuda = Deuda::query()
            ->whereKey($deudaId)
            ->where('representante_id', $user->id)
            ->first() ?? abort(response()->json([
                'status' => 404,
                'msg' => __('finanzas.deuda_no_encontrada'),
            ], 404));

        return $this->deudas->registrarAbono($deuda, [
            'origen' => OrigenAbono::Monedero->value,
            'monto' => $montoDecimal,
        ], $user);
    }

    /**
     * @param  array<string, mixed>  $filtros
     * @return array<string, mixed>
     */
    public function movimientos(User $user, array $filtros = [], int $perPage = 25): array
    {
        return $this->monederos->consultarDetalle($user, $filtros, $perPage);
    }

    /** Búsqueda estricta por `username` exacto (nunca `LIKE` ni auto-búsqueda). */
    public function buscarDestinatario(User $user, string $identificador): User
    {
        $this->exigirTransferenciasHabilitadas();

        $clave = trim($identificador);
        if ($clave === '') {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('finanzas.destinatario_no_encontrado'),
            ], 404));
        }

        $destino = User::query()
            ->where('username', $clave)
            ->whereKeyNot($user->id)
            ->whereNull('suspended_at')
            ->first();

        if ($destino === null) {
            throw new HttpResponseException(response()->json([
                'status' => 404,
                'msg' => __('finanzas.destinatario_no_encontrado'),
            ], 404));
        }

        return $destino;
    }

    /** @return array<string, mixed> */
    public function transferir(User $user, int $destinoUserId, string $montoDecimal, ?string $descripcion = null): array
    {
        $this->exigirTransferenciasHabilitadas();

        $destino = User::query()
            ->whereKey($destinoUserId)
            ->whereNull('suspended_at')
            ->first() ?? abort(response()->json([
                'status' => 404,
                'msg' => __('finanzas.destinatario_no_encontrado'),
            ], 404));

        return $this->monederos->transferir(
            $user,
            $destino,
            Dinero::desdeDecimal($montoDecimal),
            $user,
            $descripcion,
        );
    }

    private function exigirTransferenciasHabilitadas(): void
    {
        if (! ConfiguracionFinanzas::actual()->permitir_transferencia_monedero) {
            throw new HttpResponseException(response()->json([
                'status' => 403,
                'msg' => __('finanzas.transferencia_deshabilitada'),
            ], 403));
        }
    }
}
