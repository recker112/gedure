<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\EstadoMovimientoBancario;
use App\Enums\Finanzas\EstadoPagoReportado;
use App\Enums\Finanzas\MetodoPago;
use App\Enums\Finanzas\TipoVerificacionPago;
use App\Enums\Usuarios\TipoActividad;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\MovimientoBancario;
use App\Models\Finanzas\PagoReportado;
use App\Models\Finanzas\TasaCambio;
use App\Models\User;
use App\Notifications\Finanzas\PagoRechazadoNotification;
use App\Services\Usuarios\Bitacora;
use App\Support\Dinero;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Administración y revisión manual de pagos reportados
 * (docs/fases/fase-6-pagos.md §4.5 y §6.1).
 */
class PagoAdminService
{
    public function __construct(
        private readonly PagoAcreditacionService $acreditacion,
        private readonly EmparejadorPagosService $emparejador,
        private readonly Bitacora $bitacora,
    ) {}

    /**
     * @param  array<string, mixed>  $filtros
     * @return array{paginado: LengthAwarePaginator<int, PagoReportado>, resumen: array<string, int>}
     */
    public function listar(array $filtros = [], int $perPage = 25): array
    {
        $query = PagoReportado::query()->with([
            'representante:id,name,username,email',
            'cuentaBancaria:id,banco_codigo,banco_nombre,numero_cuenta',
            'verificadoPor:id,name,username',
        ]);

        if (! empty($filtros['search']) && is_string($filtros['search']) && ($texto = trim($filtros['search'])) !== '') {
            $like = '%'.addcslashes($texto, '\\%_').'%';
            $query->where(fn ($w) => $w
                ->where('referencia', 'like', $like)
                ->orWhere('referencia_normalizada', 'like', $like)
                ->orWhereHas('representante', fn ($r) => $r->where('name', 'like', $like)->orWhere('username', 'like', $like)));
        }

        $estadoRaw = isset($filtros['estado']) ? (string) $filtros['estado'] : '';
        if ($estadoRaw === 'por_revisar') {
            $query->whereIn('estado', [EstadoPagoReportado::Pendiente->value, EstadoPagoReportado::EnRevision->value]);
        } elseif ($estadoRaw !== '' && ($estado = EstadoPagoReportado::tryFrom($estadoRaw)) !== null) {
            $query->where('estado', $estado->value);
        }

        foreach (['cuenta_bancaria_id', 'representante_id'] as $campo) {
            if (! empty($filtros[$campo])) {
                $query->where($campo, (int) $filtros[$campo]);
            }
        }

        if (! empty($filtros['metodo']) && ($metodo = MetodoPago::tryFrom((string) $filtros['metodo'])) !== null) {
            $query->where('metodo', $metodo->value);
        }

        if (! empty($filtros['fecha_desde']) && is_string($filtros['fecha_desde'])) {
            $query->whereDate('fecha_pago', '>=', trim($filtros['fecha_desde']));
        }

        if (! empty($filtros['fecha_hasta']) && is_string($filtros['fecha_hasta'])) {
            $query->whereDate('fecha_pago', '<=', trim($filtros['fecha_hasta']));
        }

        if (in_array($estadoRaw, ['por_revisar', 'pendiente', 'en_revision'], true)) {
            $query->orderBy('fecha_pago')->orderBy('id');
        } else {
            $query->orderByDesc('id');
        }

        $conteos = PagoReportado::query()
            ->when(! empty($filtros['cuenta_bancaria_id']), fn ($q) => $q->where('cuenta_bancaria_id', (int) $filtros['cuenta_bancaria_id']))
            ->selectRaw('estado, COUNT(*) as total')
            ->groupBy('estado')
            ->pluck('total', 'estado')
            ->all();

        $resumen = [];
        foreach (EstadoPagoReportado::cases() as $caso) {
            $resumen[$caso->value] = (int) ($conteos[$caso->value] ?? 0);
        }

        return [
            'paginado' => $query->paginate($perPage),
            'resumen' => $resumen,
        ];
    }

    /**
     * @return array{pago: PagoReportado, candidatos: list<MovimientoBancario>, tasa_sugerida: ?TasaCambio}|null
     */
    public function detalleConSugerencias(int $pagoId): ?array
    {
        $pago = PagoReportado::query()
            ->with([
                'representante:id,name,username,email',
                'cuentaBancaria',
                'movimientoBancario',
                'monederoMovimiento',
                'verificadoPor:id,name,username',
            ])
            ->find($pagoId);

        if ($pago === null) {
            return null;
        }

        $candidatos = [];
        if ($pago->estado->admiteVerificacion()) {
            $config = ConfiguracionFinanzas::actual();
            $ventana = max(0, (int) $config->conciliacion_ventana_dias);
            $digitos = max(0, (int) $config->conciliacion_digitos_referencia);

            $disponibles = MovimientoBancario::query()
                ->where('cuenta_bancaria_id', $pago->cuenta_bancaria_id)
                ->where('estado', EstadoMovimientoBancario::Disponible->value)
                ->where('monto_ves_centavos', $pago->monto_ves_centavos)
                ->whereBetween('fecha_movimiento', [
                    $pago->fecha_pago->copy()->subDays($ventana + 3)->toDateString(),
                    $pago->fecha_pago->copy()->addDays($ventana + 3)->toDateString(),
                ])
                ->get();

            $exactos = $this->emparejador->buscarCandidatos($pago, $disponibles, $ventana, $digitos);
            $idsExactos = array_flip(array_map(fn (MovimientoBancario $m) => $m->id, $exactos));

            $otros = $disponibles
                ->reject(fn (MovimientoBancario $m) => isset($idsExactos[$m->id]))
                ->sortBy(fn (MovimientoBancario $m) => abs($pago->fecha_pago->diffInDays($m->fecha_movimiento)))
                ->values()
                ->all();

            $candidatos = array_slice([...$exactos, ...$otros], 0, 10);
        }

        return [
            'pago' => $pago,
            'candidatos' => $candidatos,
            'tasa_sugerida' => $this->acreditacion->resolverTasaParaFecha($pago->fecha_pago),
        ];
    }

    /** @param array<string, mixed> $datos */
    public function aprobar(PagoReportado $pago, array $datos, User $actor): PagoReportado
    {
        $movimiento = ! empty($datos['movimiento_bancario_id'])
            ? MovimientoBancario::query()->findOrFail((int) $datos['movimiento_bancario_id'])
            : null;

        $observacion = isset($datos['observacion']) && trim((string) $datos['observacion']) !== ''
            ? trim((string) $datos['observacion'])
            : null;

        if ($movimiento === null && $observacion === null) {
            throw ValidationException::withMessages([
                'observacion' => [__('finanzas.pago_observacion_requerida_sin_movimiento')],
            ]);
        }

        $tasaOverride = ! empty($datos['tasa_bcv'])
            ? Dinero::tasaDesdeDecimal((string) $datos['tasa_bcv'])
            : null;

        $autoAplicarOverride = array_key_exists('auto_aplicar_deudas', $datos) && $datos['auto_aplicar_deudas'] !== null
            ? (bool) $datos['auto_aplicar_deudas']
            : null;

        return $this->acreditacion->acreditar(
            pagoRef: $pago,
            tipo: TipoVerificacionPago::Manual,
            movimientoRef: $movimiento,
            actor: $actor,
            autoAplicarOverride: $autoAplicarOverride,
            tasaBcvX10000Override: $tasaOverride,
            observacion: $observacion,
        );
    }

    public function rechazar(PagoReportado $pagoRef, string $motivo, User $actor): PagoReportado
    {
        return DB::transaction(function () use ($pagoRef, $motivo, $actor): PagoReportado {
            /** @var PagoReportado $pago */
            $pago = PagoReportado::query()->whereKey($pagoRef->id)->lockForUpdate()->firstOrFail();
            if (! $pago->estado->admiteVerificacion()) {
                throw ValidationException::withMessages(['pago' => [__('finanzas.pago_ya_procesado')]]);
            }

            $pago->forceFill([
                'estado' => EstadoPagoReportado::Rechazado,
                'motivo_rechazo' => trim($motivo),
                'motivo_revision' => null,
                'verificado_por' => $actor->id,
                'verificado_at' => now(),
            ])->save();

            $representante = User::withTrashed()->findOrFail($pago->representante_id);
            $this->bitacora->registrar($representante, TipoActividad::PagoRechazado, $actor, [
                'referencia' => $pago->referencia,
            ]);

            if (! $representante->trashed() && ! $representante->isSuspended()) {
                $representante->notify(new PagoRechazadoNotification(
                    pagoId: $pago->id,
                    referencia: $pago->referencia,
                    motivo: trim($motivo),
                ));
            }

            return $pago->fresh([
                'representante:id,name,username,email',
                'cuentaBancaria:id,banco_codigo,banco_nombre,numero_cuenta',
                'verificadoPor:id,name,username',
            ]);
        });
    }

    /**
     * @return array{conciliados: int, ambiguos: int, incidencias: list<array{pago_id: int, referencia: string, motivo: string}>}
     */
    public function reconciliar(?int $cuentaBancariaId = null): array
    {
        $cuentasIds = $cuentaBancariaId !== null
            ? [$cuentaBancariaId]
            : PagoReportado::query()
                ->whereIn('estado', [EstadoPagoReportado::Pendiente->value, EstadoPagoReportado::EnRevision->value])
                ->distinct()
                ->pluck('cuenta_bancaria_id')
                ->all();

        $conciliados = 0;
        $ambiguos = 0;
        $incidencias = [];

        foreach ($cuentasIds as $id) {
            $res = $this->emparejador->emparejarCuenta((int) $id);
            $conciliados += $res['conciliados'];
            $ambiguos += $res['ambiguos'];
            $incidencias = [...$incidencias, ...$res['incidencias']];
        }

        return [
            'conciliados' => $conciliados,
            'ambiguos' => $ambiguos,
            'incidencias' => $incidencias,
        ];
    }
}
