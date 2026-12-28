<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\EstadoPagoReportado;
use App\Enums\Finanzas\MetodoPago;
use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\CuentaBancaria;
use App\Models\Finanzas\PagoReportado;
use App\Models\User;
use App\Notifications\Finanzas\PagoReportadoNotification;
use App\Support\Dinero;
use App\Support\ReferenciaBancaria;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Autoservicio de reporte y consulta de pagos del representante
 * (docs/fases/fase-6-pagos.md §4.1 y §6.2).
 */
class MisPagosService
{
    public function __construct(private readonly EmparejadorPagosService $emparejador) {}

    /**
     * @return array{cuentas: Collection<int, CuentaBancaria>, bancos_ve: list<array{codigo: string, nombre: string}>, auto_aplicar_pagos_verificados: bool}
     */
    public function cuentasActivas(): array
    {
        return [
            'cuentas' => CuentaBancaria::query()
                ->where('activa', true)
                ->orderBy('banco_nombre')
                ->orderBy('id')
                ->get(),
            'bancos_ve' => array_values((array) config('bancos_ve', [])),
            'auto_aplicar_pagos_verificados' => ConfiguracionFinanzas::actual()->auto_aplicar_pagos_verificados,
        ];
    }

    /**
     * @param  array<string, mixed>  $filtros
     * @return LengthAwarePaginator<int, PagoReportado>
     */
    public function listar(User $user, array $filtros = [], int $perPage = 25): LengthAwarePaginator
    {
        $query = PagoReportado::query()
            ->with(['cuentaBancaria:id,banco_codigo,banco_nombre,numero_cuenta'])
            ->where('representante_id', $user->id)
            ->orderByDesc('id');

        if (! empty($filtros['estado']) && ($estado = EstadoPagoReportado::tryFrom((string) $filtros['estado'])) !== null) {
            $query->where('estado', $estado->value);
        }

        if (! empty($filtros['fecha_desde']) && is_string($filtros['fecha_desde'])) {
            $query->whereDate('fecha_pago', '>=', trim($filtros['fecha_desde']));
        }

        if (! empty($filtros['fecha_hasta']) && is_string($filtros['fecha_hasta'])) {
            $query->whereDate('fecha_pago', '<=', trim($filtros['fecha_hasta']));
        }

        return $query->paginate($perPage);
    }

    /** @param array<string, mixed> $datos */
    public function reportar(User $user, array $datos, ?UploadedFile $comprobante = null): PagoReportado
    {
        $cuenta = CuentaBancaria::query()->findOrFail((int) $datos['cuenta_bancaria_id']);
        if (! $cuenta->activa) {
            throw ValidationException::withMessages(['cuenta_bancaria_id' => [__('finanzas.pago_cuenta_inactiva')]]);
        }

        $metodo = MetodoPago::from((string) $datos['metodo']);
        $metodoPermitido = $metodo === MetodoPago::Transferencia
            ? $cuenta->acepta_transferencia
            : $cuenta->acepta_pago_movil;
        if (! $metodoPermitido) {
            throw ValidationException::withMessages(['metodo' => [__('finanzas.pago_metodo_no_admitido')]]);
        }

        $referencia = trim((string) $datos['referencia']);
        $referenciaNorm = ReferenciaBancaria::normalizar($referencia);
        if ($referenciaNorm === '') {
            throw ValidationException::withMessages(['referencia' => [__('validation.required', ['attribute' => 'referencia'])]]);
        }

        $montoVes = Dinero::desdeDecimal((string) $datos['monto_ves']);
        if ($montoVes <= 0) {
            throw ValidationException::withMessages(['monto_ves' => [__('finanzas.pago_monto_invalido')]]);
        }

        $fechaPago = (string) $datos['fecha_pago'];
        $duplicado = PagoReportado::query()
            ->where('cuenta_bancaria_id', $cuenta->id)
            ->where('referencia_normalizada', $referenciaNorm)
            ->where('monto_ves_centavos', $montoVes)
            ->whereDate('fecha_pago', $fechaPago)
            ->whereNotIn('estado', [EstadoPagoReportado::Rechazado->value, EstadoPagoReportado::Cancelado->value])
            ->exists();

        if ($duplicado) {
            throw ValidationException::withMessages(['referencia' => [__('finanzas.pago_duplicado')]]);
        }

        $bancoCodigo = isset($datos['banco_origen_codigo']) && is_string($datos['banco_origen_codigo']) && $datos['banco_origen_codigo'] !== ''
            ? $datos['banco_origen_codigo']
            : null;
        $bancoNombre = $bancoCodigo !== null ? $this->nombreBancoPorCodigo($bancoCodigo) : null;

        $rutaComprobante = null;
        $nombreComprobante = null;
        $mimeComprobante = null;

        if ($comprobante !== null) {
            $extension = strtolower($comprobante->guessExtension() ?: $comprobante->getClientOriginalExtension() ?: 'bin');
            $directorio = 'finanzas/comprobantes/'.now()->format('Y/m');
            $archivo = Str::uuid()->toString().".{$extension}";
            $rutaComprobante = "{$directorio}/{$archivo}";
            $nombreComprobante = mb_substr(basename($comprobante->getClientOriginalName()), 0, 255);
            $mimeComprobante = $comprobante->getMimeType();
            Storage::disk('local')->putFileAs($directorio, $comprobante, $archivo);
        }

        $autoAplicar = array_key_exists('auto_aplicar_deudas', $datos)
            ? (bool) $datos['auto_aplicar_deudas']
            : ConfiguracionFinanzas::actual()->auto_aplicar_pagos_verificados;

        $pago = PagoReportado::query()->create([
            'representante_id' => $user->id,
            'cuenta_bancaria_id' => $cuenta->id,
            'metodo' => $metodo,
            'banco_origen_codigo' => $bancoCodigo,
            'banco_origen_nombre' => $bancoNombre,
            'referencia' => $referencia,
            'referencia_normalizada' => $referenciaNorm,
            'monto_ves_centavos' => $montoVes,
            'fecha_pago' => $fechaPago,
            'telefono_origen' => $this->textoOpcional($datos['telefono_origen'] ?? null),
            'cedula_titular_origen' => $this->textoOpcional($datos['cedula_titular_origen'] ?? null),
            'observacion_representante' => $this->textoOpcional($datos['observacion_representante'] ?? null),
            'auto_aplicar_deudas' => $autoAplicar,
            'comprobante_ruta' => $rutaComprobante,
            'comprobante_nombre' => $nombreComprobante,
            'comprobante_mime' => $mimeComprobante,
            'estado' => EstadoPagoReportado::Pendiente,
        ]);

        $pago = $this->emparejador->intentarEmparejarPago($pago);

        if ($pago->estado->admiteVerificacion()) {
            $this->notificarVerificadores($pago, $user);
        }

        return $pago->load(['cuentaBancaria:id,banco_codigo,banco_nombre,numero_cuenta']);
    }

    public function buscarPropio(User $user, int $pagoId): PagoReportado
    {
        return PagoReportado::query()
            ->whereKey($pagoId)
            ->where('representante_id', $user->id)
            ->first() ?? abort(response()->json([
                'status' => 404,
                'msg' => __('finanzas.pago_no_encontrado'),
            ], 404));
    }

    public function cancelar(User $user, int $pagoId): PagoReportado
    {
        return DB::transaction(function () use ($user, $pagoId): PagoReportado {
            $pago = PagoReportado::query()
                ->whereKey($pagoId)
                ->where('representante_id', $user->id)
                ->lockForUpdate()
                ->first() ?? abort(response()->json([
                    'status' => 404,
                    'msg' => __('finanzas.pago_no_encontrado'),
                ], 404));

            if (! $pago->estado->esCancelable()) {
                throw ValidationException::withMessages(['pago' => [__('finanzas.pago_no_cancelable')]]);
            }

            $pago->forceFill([
                'estado' => EstadoPagoReportado::Cancelado,
                'motivo_revision' => null,
            ])->save();

            return $pago->fresh(['cuentaBancaria:id,banco_codigo,banco_nombre,numero_cuenta']);
        });
    }

    private function notificarVerificadores(PagoReportado $pago, User $reportante): void
    {
        $owners = User::role(Role::Owner)->whereNull('suspended_at')->get();
        $conPermiso = User::permission(Permission::FinanzasPagoVerificar)->whereNull('suspended_at')->get();

        $destinatarios = $owners
            ->merge($conPermiso)
            ->unique('id')
            ->reject(fn (User $u) => (int) $u->id === (int) $reportante->id);

        if ($destinatarios->isEmpty()) {
            return;
        }

        $notificacion = new PagoReportadoNotification(
            pagoId: $pago->id,
            representanteNombre: $reportante->name ?: $reportante->username,
            montoVes: Dinero::aDecimal($pago->monto_ves_centavos),
            referencia: $pago->referencia,
        );

        foreach ($destinatarios as $destinatario) {
            $destinatario->notify($notificacion);
        }
    }

    private function nombreBancoPorCodigo(string $codigo): ?string
    {
        foreach ((array) config('bancos_ve', []) as $banco) {
            if (($banco['codigo'] ?? null) === $codigo) {
                return (string) ($banco['nombre'] ?? $codigo);
            }
        }

        return null;
    }

    private function textoOpcional(mixed $valor): ?string
    {
        if (! is_string($valor)) {
            return null;
        }

        $limpio = trim($valor);

        return $limpio === '' ? null : $limpio;
    }
}
