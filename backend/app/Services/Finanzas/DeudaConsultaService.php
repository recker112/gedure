<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\TipoConcepto;
use App\Enums\Role;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\DeudaAbono;
use App\Models\Finanzas\TasaCambio;
use App\Models\User;
use App\Support\Dinero;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

/**
 * Consultas de lectura, filtros, resumen financiero y búsqueda de representantes
 * asociadas a deudas.
 */
class DeudaConsultaService
{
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
}
