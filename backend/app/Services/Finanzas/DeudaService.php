<?php

namespace App\Services\Finanzas;

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\OrigenAbono;
use App\Enums\Finanzas\TipoConcepto;
use App\Enums\Role;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Finanzas\ConceptoCobro;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\DeudaAbono;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\TasaCambio;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Notifications\Finanzas\DeudaCreadaNotification;
use App\Support\Dinero;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Gestión de deudas, abonos (`taquilla` y `monedero`), exoneraciones y
 * anulaciones con reverso automático (docs/fases/fase-5-finanzas.md §3.5, §3.6 y §4.3).
 */
class DeudaService
{
    public function __construct(private readonly MonederoService $monederos) {}

    /** @return Collection<int, User> */
    public function buscarRepresentantes(string $busqueda): Collection
    {
        $like = '%'.addcslashes(trim($busqueda), '\\%_').'%';

        return User::query()
            ->whereHas('roles', fn (Builder $query) => $query->where('name', Role::Representante->value))
            ->where(fn (Builder $query) => $query
                ->where('name', 'like', $like)
                ->orWhere('username', 'like', $like))
            ->orderBy('name')
            ->orderBy('id')
            ->limit(10)
            ->get(['id', 'name', 'username']);
    }

    /** @return array<string, mixed> */
    public function resumen(?int $periodoId = null): array
    {
        $config = ConfiguracionFinanzas::actual();
        $tz = (string) config('app.school_timezone', 'America/Caracas');
        $hoy = CarbonImmutable::now($tz)->startOfDay();
        $limiteVencida = $hoy->subDays(max(0, $config->dias_gracia_mora))->toDateString();

        $abiertas = Deuda::query()
            ->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value])
            ->when($periodoId !== null, fn ($q) => $q->where('periodo_escolar_id', $periodoId))
            ->get(['moneda', 'monto_centavos', 'pagado_centavos', 'fecha_vencimiento', 'estudiante_id']);

        $porCobrar = ['USD' => 0, 'VES' => 0];
        $vencido = ['USD' => 0, 'VES' => 0];
        $vencidasCount = 0;
        $morososIds = [];

        foreach ($abiertas as $d) {
            $saldo = max(0, $d->monto_centavos - $d->pagado_centavos);
            $porCobrar[$d->moneda->value] += $saldo;
            if ($d->fecha_vencimiento->toDateString() < $limiteVencida) {
                $vencido[$d->moneda->value] += $saldo;
                $vencidasCount++;
                if ($d->estudiante_id !== null) {
                    $morososIds[$d->estudiante_id] = true;
                }
            }
        }

        $inicioMes = $hoy->startOfMonth()->utc();
        $finMes = $hoy->endOfMonth()->utc();
        $abonosMes = DeudaAbono::query()
            ->whereNull('anulado_at')
            ->whereBetween('created_at', [$inicioMes, $finMes])
            ->get(['moneda_recibida', 'monto_recibido_centavos']);

        $recaudado = ['USD' => 0, 'VES' => 0];
        foreach ($abonosMes as $abono) {
            $recaudado[$abono->moneda_recibida->value] += $abono->monto_recibido_centavos;
        }

        $tasa = TasaCambio::vigente('USD');

        return [
            'por_cobrar_usd_centavos' => $porCobrar['USD'],
            'por_cobrar_usd' => Dinero::aDecimal($porCobrar['USD']),
            'por_cobrar_ves_centavos' => $porCobrar['VES'],
            'por_cobrar_ves' => Dinero::aDecimal($porCobrar['VES']),
            'vencido_usd_centavos' => $vencido['USD'],
            'vencido_usd' => Dinero::aDecimal($vencido['USD']),
            'vencido_ves_centavos' => $vencido['VES'],
            'vencido_ves' => Dinero::aDecimal($vencido['VES']),
            'recaudado_mes_usd_centavos' => $recaudado['USD'],
            'recaudado_mes_usd' => Dinero::aDecimal($recaudado['USD']),
            'recaudado_mes_ves_centavos' => $recaudado['VES'],
            'recaudado_mes_ves' => Dinero::aDecimal($recaudado['VES']),
            'deudas_vencidas_count' => $vencidasCount,
            'estudiantes_morosos_count' => count($morososIds),
            'dias_gracia_mora' => $config->dias_gracia_mora,
            'tasa_vigente' => $tasa !== null ? [
                'tasa_x10000' => $tasa->tasa_x10000,
                'tasa' => $tasa->tasaDecimal(),
                'fecha_valor' => $tasa->fecha_valor->toDateString(),
            ] : null,
        ];
    }

    public function limiteVencidaActual(?ConfiguracionFinanzas $config = null): string
    {
        $config ??= ConfiguracionFinanzas::actual();
        $tz = (string) config('app.school_timezone', 'America/Caracas');

        return CarbonImmutable::now($tz)->startOfDay()->subDays(max(0, $config->dias_gracia_mora))->toDateString();
    }

    /**
     * Construye la consulta filtrada de deudas (compartida con `DeudaAgrupadaService`).
     *
     * @param  array<string, mixed>  $filtros
     * @return Builder<Deuda>
     */
    public function construirConsulta(array $filtros = []): Builder
    {
        $query = Deuda::query();

        if (! empty($filtros['search']) && is_string($filtros['search']) && ($texto = trim($filtros['search'])) !== '') {
            $like = '%'.addcslashes($texto, '\\%_').'%';
            $query->where(fn ($w) => $w
                ->where('descripcion', 'like', $like)
                ->orWhereHas('estudiante', fn ($e) => $e->where('nombres', 'like', $like)->orWhere('apellidos', 'like', $like)->orWhere('cedula', 'like', $like))
                ->orWhereHas('representante', fn ($r) => $r->where('name', 'like', $like)->orWhere('username', 'like', $like)));
        }

        if (! empty($filtros['estado'])) {
            $estadoRaw = (string) $filtros['estado'];
            if ($estadoRaw === 'abiertas') {
                $query->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value]);
            } elseif ($estadoRaw === 'cerradas') {
                $query->whereIn('estado', [EstadoDeuda::Pagada->value, EstadoDeuda::Exonerada->value, EstadoDeuda::Anulada->value]);
            } elseif (($estado = EstadoDeuda::tryFrom($estadoRaw)) !== null) {
                $query->where('estado', $estado->value);
            }
        }

        if (! empty($filtros['tipo']) && ($tipo = TipoConcepto::tryFrom((string) $filtros['tipo'])) !== null) {
            $query->where('tipo', $tipo->value);
        }

        foreach (['periodo_escolar_id', 'estudiante_id', 'representante_id', 'lote_id'] as $campo) {
            if (! empty($filtros[$campo])) {
                $query->where($campo, (int) $filtros[$campo]);
            }
        }

        if (! empty($filtros['mes_correspondiente']) && is_string($filtros['mes_correspondiente'])) {
            $query->where('mes_correspondiente', trim($filtros['mes_correspondiente']));
        }

        if (filter_var($filtros['vencidas'] ?? false, FILTER_VALIDATE_BOOLEAN)) {
            $query->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value])
                ->whereDate('fecha_vencimiento', '<', $this->limiteVencidaActual());
        }

        return $query;
    }

    /**
     * @param  array<string, mixed>  $filtros
     * @return LengthAwarePaginator<int, Deuda>
     */
    public function listar(array $filtros = [], int $perPage = 25): LengthAwarePaginator
    {
        $soloAbiertas = ((string) ($filtros['estado'] ?? '') === 'abiertas')
            || filter_var($filtros['vencidas'] ?? false, FILTER_VALIDATE_BOOLEAN);

        $query = $this->construirConsulta($filtros)->with([
            'estudiante:id,cedula,nacionalidad,nombres,apellidos,becado',
            'representante:id,name,username,email',
            'periodoEscolar:id,nombre',
            'concepto:id,nombre,tipo',
        ]);

        if ($soloAbiertas) {
            $query->orderBy('fecha_vencimiento')->orderBy('id');
        } else {
            $query->orderByDesc('fecha_vencimiento')->orderByDesc('id');
        }

        return $query->paginate($perPage);
    }

    /** @param array<string, mixed> $datos */
    public function crearIndividual(array $datos, ?User $actor = null, bool $notificar = true): Deuda
    {
        $concepto = ! empty($datos['concepto_id']) ? ConceptoCobro::query()->find((int) $datos['concepto_id']) : null;
        $estudiante = ! empty($datos['estudiante_id']) ? Estudiante::query()->find((int) $datos['estudiante_id']) : null;

        $representanteId = $datos['representante_id'] ?? $estudiante?->representantePrincipal()?->id;
        if ($representanteId === null) {
            throw ValidationException::withMessages(['representante_id' => [__('finanzas.deuda_sin_representante')]]);
        }

        $montoOriginal = isset($datos['monto'])
            ? Dinero::desdeDecimal($datos['monto'])
            : ($concepto?->monto_centavos ?? 0);
        if ($montoOriginal <= 0) {
            throw ValidationException::withMessages(['monto' => [__('finanzas.monto_invalido')]]);
        }

        $descuento = isset($datos['descuento']) && $datos['descuento'] !== '' ? Dinero::desdeDecimal($datos['descuento']) : 0;
        if ($descuento >= $montoOriginal) {
            throw ValidationException::withMessages(['descuento' => [__('finanzas.deuda_descuento_invalido')]]);
        }

        $motivoAjuste = isset($datos['motivo_ajuste']) && trim((string) $datos['motivo_ajuste']) !== '' ? trim((string) $datos['motivo_ajuste']) : null;
        if ($descuento > 0 && $motivoAjuste === null) {
            throw ValidationException::withMessages(['motivo_ajuste' => [__('finanzas.deuda_motivo_descuento')]]);
        }

        $autoCobrar = (bool) ($datos['auto_cobrar_monedero'] ?? false);
        $periodoEscolarId = array_key_exists('periodo_escolar_id', $datos) && $datos['periodo_escolar_id'] !== null
            ? (int) $datos['periodo_escolar_id']
            : PeriodoEscolar::query()->where('estado', EstadoPeriodo::Activo)->value('id');

        return DB::transaction(function () use ($datos, $concepto, $estudiante, $representanteId, $montoOriginal, $descuento, $motivoAjuste, $actor, $autoCobrar, $periodoEscolarId, $notificar): Deuda {
            $deuda = Deuda::query()->create([
                'lote_id' => $datos['lote_id'] ?? null,
                'concepto_id' => $concepto?->id,
                'periodo_escolar_id' => $periodoEscolarId,
                'estudiante_id' => $estudiante?->id,
                'representante_id' => (int) $representanteId,
                'tipo' => $datos['tipo'] ?? $concepto?->tipo->value ?? TipoConcepto::Otro->value,
                'descripcion' => trim((string) ($datos['descripcion'] ?? $concepto?->nombre ?? 'Cargo')),
                'mes_correspondiente' => $datos['mes_correspondiente'] ?? null,
                'moneda' => $datos['moneda'] ?? $concepto?->moneda->value ?? Moneda::Usd->value,
                'monto_original_centavos' => $montoOriginal,
                'descuento_centavos' => $descuento,
                'monto_centavos' => $montoOriginal - $descuento,
                'pagado_centavos' => 0,
                'estado' => EstadoDeuda::Pendiente,
                'fecha_emision' => $datos['fecha_emision'],
                'fecha_vencimiento' => $datos['fecha_vencimiento'],
                'motivo_ajuste' => $motivoAjuste,
                'creada_por' => $actor?->id,
            ]);

            if ($autoCobrar) {
                $this->intentarAutoCobro($deuda, $actor);
            }

            if ($notificar) {
                $rep = User::query()->whereKey((int) $representanteId)->whereNull('suspended_at')->first();
                if ($rep !== null) {
                    $rep->notify(new DeudaCreadaNotification(
                        cantidad: 1,
                        moneda: $deuda->moneda->value,
                        monto: Dinero::aDecimal($deuda->monto_centavos),
                        descripcion: $deuda->descripcion,
                        deudaId: $deuda->id,
                        loteId: $deuda->lote_id,
                    ));
                }
            }

            return $deuda->fresh(['estudiante', 'representante:id,name,username,email', 'periodoEscolar:id,nombre', 'concepto:id,nombre,tipo', 'abonos']);
        });
    }

    /**
     * @param  array<string, mixed>  $datos
     * @return array{deuda: Deuda, abono: DeudaAbono}
     */
    public function registrarAbono(Deuda $deudaRef, array $datos, ?User $actor = null): array
    {
        $origen = OrigenAbono::from($datos['origen']);
        if ($origen === OrigenAbono::PagoVerificado) {
            throw ValidationException::withMessages(['origen' => [__('finanzas.deuda_origen_invalido')]]);
        }

        return DB::transaction(function () use ($deudaRef, $datos, $origen, $actor): array {
            /** @var Deuda $deuda */
            $deuda = Deuda::query()->whereKey($deudaRef->id)->lockForUpdate()->firstOrFail();
            if (! $deuda->estado->admiteAbono()) {
                throw ValidationException::withMessages(['deuda' => [__('finanzas.deuda_no_admite_abono')]]);
            }

            $monedaRecibida = $origen === OrigenAbono::Monedero
                ? Moneda::Usd
                : Moneda::from($datos['moneda_recibida'] ?? $deuda->moneda->value);

            $tasaX10000 = (! empty($datos['tasa_bcv']))
                ? Dinero::tasaDesdeDecimal($datos['tasa_bcv'])
                : TasaCambio::vigente('USD')?->tasa_x10000;

            $montoInput = Dinero::desdeDecimal($datos['monto']);
            if ($montoInput <= 0) {
                throw ValidationException::withMessages(['monto' => [__('finanzas.monto_invalido')]]);
            }

            if ($monedaRecibida !== $deuda->moneda) {
                if ($tasaX10000 === null || $tasaX10000 <= 0) {
                    throw ValidationException::withMessages(['tasa_bcv' => [__('finanzas.deuda_tasa_requerida')]]);
                }
                $montoDeudaCentavos = Dinero::convertir($montoInput, $monedaRecibida, $deuda->moneda, $tasaX10000);
            } else {
                $montoDeudaCentavos = $montoInput;
            }

            $pendiente = $deuda->saldoPendienteCentavos();
            if ($montoDeudaCentavos <= 0 || $montoDeudaCentavos > $pendiente) {
                throw ValidationException::withMessages(['monto' => [__('finanzas.deuda_sobrepago')]]);
            }

            $movimientoId = null;
            if ($origen === OrigenAbono::Monedero) {
                $rep = User::withTrashed()->findOrFail($deuda->representante_id);
                $mov = $this->monederos->debitarParaDeuda($rep, $deuda, $montoInput, $actor, $deuda->moneda === Moneda::Ves ? $tasaX10000 : null);
                $movimientoId = $mov->id;
            }

            $abono = DeudaAbono::query()->create([
                'deuda_id' => $deuda->id,
                'monedero_movimiento_id' => $movimientoId,
                'origen' => $origen,
                'monto_deuda_centavos' => $montoDeudaCentavos,
                'moneda_recibida' => $monedaRecibida,
                'monto_recibido_centavos' => $montoInput,
                'tasa_bcv_x10000' => $monedaRecibida !== $deuda->moneda ? $tasaX10000 : null,
                'referencia' => ! empty($datos['referencia']) ? trim((string) $datos['referencia']) : null,
                'observacion' => ! empty($datos['observacion']) ? trim((string) $datos['observacion']) : null,
                'registrado_por' => $actor?->id,
            ]);

            $nuevoPagado = $deuda->pagado_centavos + $montoDeudaCentavos;
            $saldada = $nuevoPagado >= $deuda->monto_centavos;
            $deuda->fill([
                'pagado_centavos' => $nuevoPagado,
                'estado' => $saldada ? EstadoDeuda::Pagada : EstadoDeuda::Parcial,
                'pagada_at' => $saldada ? now() : null,
            ])->save();

            return [
                'deuda' => $deuda->fresh(['estudiante', 'representante:id,name,username,email', 'periodoEscolar:id,nombre', 'abonos.registradoPor:id,name,username']),
                'abono' => $abono->load('registradoPor:id,name,username'),
            ];
        });
    }

    public function exonerar(Deuda $deudaRef, string $motivo, User $actor): Deuda
    {
        return DB::transaction(function () use ($deudaRef, $motivo): Deuda {
            $deuda = Deuda::query()->whereKey($deudaRef->id)->lockForUpdate()->firstOrFail();
            if (! $deuda->estado->admiteAbono()) {
                throw ValidationException::withMessages(['deuda' => [__('finanzas.deuda_no_exonerar')]]);
            }

            $deuda->fill(['estado' => EstadoDeuda::Exonerada, 'motivo_ajuste' => trim($motivo)])->save();

            return $deuda->fresh(['estudiante', 'representante:id,name,username,email', 'periodoEscolar:id,nombre', 'abonos']);
        });
    }

    /** @return array{deuda: Deuda, reversos_monedero_count: int, reversos_monedero_centavos: int} */
    public function anular(Deuda $deudaRef, string $motivo, User $actor): array
    {
        return DB::transaction(function () use ($deudaRef, $motivo, $actor): array {
            $deuda = Deuda::query()->whereKey($deudaRef->id)->lockForUpdate()->firstOrFail();
            if ($deuda->estado === EstadoDeuda::Anulada) {
                throw ValidationException::withMessages(['deuda' => [__('finanzas.deuda_ya_anulada')]]);
            }

            $abonosVigentes = DeudaAbono::query()->where('deuda_id', $deuda->id)->whereNull('anulado_at')->lockForUpdate()->get();
            $rep = User::withTrashed()->findOrFail($deuda->representante_id);
            $reversosCount = 0;
            $reversosTotal = 0;

            foreach ($abonosVigentes as $abono) {
                if ($abono->origen === OrigenAbono::Monedero) {
                    $this->monederos->acreditarReversoDeuda($rep, $deuda, $abono->monto_recibido_centavos, $actor, "Reverso por anulación de deuda: {$deuda->descripcion}");
                    $reversosCount++;
                    $reversosTotal += $abono->monto_recibido_centavos;
                }
                $abono->forceFill(['anulado_at' => now(), 'anulado_por' => $actor->id])->save();
            }

            $deuda->fill([
                'estado' => EstadoDeuda::Anulada,
                'motivo_ajuste' => trim($motivo),
                'anulada_por' => $actor->id,
                'anulada_at' => now(),
            ])->save();

            return [
                'deuda' => $deuda->fresh(['estudiante', 'representante:id,name,username,email', 'periodoEscolar:id,nombre', 'abonos']),
                'reversos_monedero_count' => $reversosCount,
                'reversos_monedero_centavos' => $reversosTotal,
            ];
        });
    }

    /** Intenta cobrar el saldo disponible del monedero sobre la deuda recién creada. */
    private function intentarAutoCobro(Deuda $deuda, ?User $actor): void
    {
        $rep = User::withTrashed()->find($deuda->representante_id);
        $monedero = $rep !== null ? Monedero::query()->where('user_id', $rep->id)->lockForUpdate()->first() : null;
        if ($rep === null || $monedero === null || $monedero->saldo_centavos <= 0) {
            return;
        }

        $saldoUsd = $monedero->saldo_centavos;
        $pendiente = $deuda->saldoPendienteCentavos();
        $tasaX10000 = $deuda->moneda === Moneda::Ves ? TasaCambio::vigente('USD')?->tasa_x10000 : null;

        if ($deuda->moneda === Moneda::Ves) {
            if ($tasaX10000 === null || $tasaX10000 <= 0) {
                return;
            }
            $montoDeuda = min($pendiente, Dinero::usdAVes($saldoUsd, $tasaX10000));
            $debitoUsd = $montoDeuda === $pendiente ? min($saldoUsd, Dinero::vesAUsd($montoDeuda, $tasaX10000)) : $saldoUsd;
        } else {
            $montoDeuda = min($pendiente, $saldoUsd);
            $debitoUsd = $montoDeuda;
        }

        if ($montoDeuda <= 0 || $debitoUsd <= 0) {
            return;
        }

        $mov = $this->monederos->debitarParaDeuda($rep, $deuda, $debitoUsd, $actor, $tasaX10000, "Cobro automático: {$deuda->descripcion}");
        DeudaAbono::query()->create([
            'deuda_id' => $deuda->id,
            'monedero_movimiento_id' => $mov->id,
            'origen' => OrigenAbono::Monedero,
            'monto_deuda_centavos' => $montoDeuda,
            'moneda_recibida' => Moneda::Usd,
            'monto_recibido_centavos' => $debitoUsd,
            'tasa_bcv_x10000' => $tasaX10000,
            'observacion' => 'Aplicado automáticamente al generar la deuda.',
            'registrado_por' => $actor?->id,
        ]);

        $saldada = $montoDeuda >= $deuda->monto_centavos;
        $deuda->fill([
            'pagado_centavos' => $montoDeuda,
            'estado' => $saldada ? EstadoDeuda::Pagada : EstadoDeuda::Parcial,
            'pagada_at' => $saldada ? now() : null,
        ])->save();
    }
}
