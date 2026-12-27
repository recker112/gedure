<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\EstadoMovimientoBancario;
use App\Enums\Finanzas\EstadoPagoReportado;
use App\Enums\Finanzas\TipoVerificacionPago;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\MovimientoBancario;
use App\Models\Finanzas\PagoReportado;
use App\Support\ReferenciaBancaria;
use Illuminate\Database\Eloquent\Collection;
use Throwable;

/**
 * Motor de emparejamiento 1:1 entre pagos reportados y movimientos bancarios
 * disponibles (docs/fases/fase-6-pagos.md §4.3).
 */
class EmparejadorPagosService
{
    public function __construct(private readonly PagoAcreditacionService $acreditacion) {}

    /**
     * @return array{conciliados: int, ambiguos: int, incidencias: list<array{pago_id: int, referencia: string, motivo: string}>}
     */
    public function emparejarCuenta(int $cuentaBancariaId): array
    {
        $config = ConfiguracionFinanzas::actual();
        $ventanaDias = max(0, (int) $config->conciliacion_ventana_dias);
        $digitosSufijo = max(0, (int) $config->conciliacion_digitos_referencia);

        $pagos = PagoReportado::query()
            ->where('cuenta_bancaria_id', $cuentaBancariaId)
            ->whereIn('estado', [EstadoPagoReportado::Pendiente->value, EstadoPagoReportado::EnRevision->value])
            ->orderBy('fecha_pago')
            ->orderBy('id')
            ->get();

        if ($pagos->isEmpty()) {
            return ['conciliados' => 0, 'ambiguos' => 0, 'incidencias' => []];
        }

        $movimientos = MovimientoBancario::query()
            ->where('cuenta_bancaria_id', $cuentaBancariaId)
            ->where('estado', EstadoMovimientoBancario::Disponible->value)
            ->orderBy('fecha_movimiento')
            ->orderBy('id')
            ->get();

        if ($movimientos->isEmpty()) {
            return ['conciliados' => 0, 'ambiguos' => 0, 'incidencias' => []];
        }

        $conciliados = 0;
        $ambiguos = 0;
        $incidencias = [];

        /** @var array<int, list<PagoReportado>> $propuestasPorMovimiento */
        $propuestasPorMovimiento = [];
        /** @var array<int, MovimientoBancario> $movimientosPorId */
        $movimientosPorId = [];

        foreach ($pagos as $pago) {
            $candidatos = $this->buscarCandidatos($pago, $movimientos, $ventanaDias, $digitosSufijo);

            if ($candidatos === []) {
                continue;
            }

            if (count($candidatos) > 1) {
                $motivo = __('finanzas.pago_empate_movimientos', ['cantidad' => count($candidatos)]);
                $this->marcarEnRevision($pago, $motivo);
                $ambiguos++;
                $incidencias[] = ['pago_id' => $pago->id, 'referencia' => $pago->referencia, 'motivo' => $motivo];

                continue;
            }

            $mov = $candidatos[0];
            $movimientosPorId[$mov->id] = $mov;
            $propuestasPorMovimiento[$mov->id][] = $pago;
        }

        foreach ($propuestasPorMovimiento as $movId => $pagosCandidatos) {
            if (count($pagosCandidatos) > 1) {
                $motivo = __('finanzas.pago_disputa_movimiento');
                foreach ($pagosCandidatos as $pago) {
                    $this->marcarEnRevision($pago, $motivo);
                    $ambiguos++;
                    $incidencias[] = ['pago_id' => $pago->id, 'referencia' => $pago->referencia, 'motivo' => $motivo];
                }

                continue;
            }

            $pago = $pagosCandidatos[0];
            $mov = $movimientosPorId[$movId];

            if ($this->acreditacion->resolverTasaParaFecha($pago->fecha_pago) === null) {
                $motivo = __('finanzas.pago_sin_tasa_bcv', ['fecha' => $pago->fecha_pago->toDateString()]);
                $this->marcarEnRevision($pago, $motivo);
                $ambiguos++;
                $incidencias[] = ['pago_id' => $pago->id, 'referencia' => $pago->referencia, 'motivo' => $motivo];

                continue;
            }

            try {
                $this->acreditacion->acreditar($pago, TipoVerificacionPago::Automatica, $mov, null);
                $conciliados++;
            } catch (Throwable $e) {
                $motivo = mb_substr($e->getMessage(), 0, 255);
                $this->marcarEnRevision($pago, $motivo);
                $ambiguos++;
                $incidencias[] = ['pago_id' => $pago->id, 'referencia' => $pago->referencia, 'motivo' => $motivo];
            }
        }

        return ['conciliados' => $conciliados, 'ambiguos' => $ambiguos, 'incidencias' => $incidencias];
    }

    /**
     * Intenta conciliar un pago recién reportado contra los movimientos
     * disponibles existentes en su cuenta bancaria.
     */
    public function intentarEmparejarPago(PagoReportado $pago): PagoReportado
    {
        if (! $pago->estado->admiteVerificacion()) {
            return $pago;
        }

        $config = ConfiguracionFinanzas::actual();
        $ventanaDias = max(0, (int) $config->conciliacion_ventana_dias);
        $digitosSufijo = max(0, (int) $config->conciliacion_digitos_referencia);

        $desde = $pago->fecha_pago->copy()->subDays($ventanaDias)->toDateString();
        $hasta = $pago->fecha_pago->copy()->addDays($ventanaDias)->toDateString();

        $movimientos = MovimientoBancario::query()
            ->where('cuenta_bancaria_id', $pago->cuenta_bancaria_id)
            ->where('estado', EstadoMovimientoBancario::Disponible->value)
            ->where('monto_ves_centavos', $pago->monto_ves_centavos)
            ->whereBetween('fecha_movimiento', [$desde, $hasta])
            ->get();

        $candidatos = $this->buscarCandidatos($pago, $movimientos, $ventanaDias, $digitosSufijo);
        if ($candidatos === []) {
            return $pago->fresh();
        }

        if (count($candidatos) > 1) {
            $this->marcarEnRevision($pago, __('finanzas.pago_empate_movimientos', ['cantidad' => count($candidatos)]));

            return $pago->fresh();
        }

        $mov = $candidatos[0];
        if ($this->acreditacion->resolverTasaParaFecha($pago->fecha_pago) === null) {
            $this->marcarEnRevision($pago, __('finanzas.pago_sin_tasa_bcv', ['fecha' => $pago->fecha_pago->toDateString()]));

            return $pago->fresh();
        }

        return $this->acreditacion->acreditar($pago, TipoVerificacionPago::Automatica, $mov, null);
    }

    /**
     * @param  Collection<int, MovimientoBancario>  $movimientos
     * @return list<MovimientoBancario>
     */
    public function buscarCandidatos(
        PagoReportado $pago,
        Collection $movimientos,
        int $ventanaDias,
        int $digitosSufijo,
    ): array {
        $exactos = [];
        $porSufijo = [];

        foreach ($movimientos as $mov) {
            if ($mov->monto_ves_centavos !== $pago->monto_ves_centavos) {
                continue;
            }

            if (abs($pago->fecha_pago->diffInDays($mov->fecha_movimiento)) > $ventanaDias) {
                continue;
            }

            if ($pago->banco_origen_codigo !== null && $mov->banco_origen_codigo !== null && $pago->banco_origen_codigo !== $mov->banco_origen_codigo) {
                continue;
            }

            $tipo = $this->tipoCoincidenciaReferencia($pago->referencia_normalizada, $mov, $digitosSufijo);
            if ($tipo === 'exacta') {
                $exactos[] = $mov;
            } elseif ($tipo === 'sufijo') {
                $porSufijo[] = $mov;
            }
        }

        return $exactos !== [] ? $exactos : $porSufijo;
    }

    /** @return 'exacta'|'sufijo'|null */
    private function tipoCoincidenciaReferencia(string $refPagoNorm, MovimientoBancario $mov, int $digitosSufijo): ?string
    {
        $primaria = ReferenciaBancaria::coincide($refPagoNorm, $mov->referencia_normalizada, $digitosSufijo);
        if ($primaria === 'exacta') {
            return 'exacta';
        }

        $secundaria = $mov->referencia_secundaria_normalizada !== null
            ? ReferenciaBancaria::coincide($refPagoNorm, $mov->referencia_secundaria_normalizada, $digitosSufijo)
            : null;

        if ($secundaria === 'exacta') {
            return 'exacta';
        }

        return ($primaria === 'sufijo' || $secundaria === 'sufijo') ? 'sufijo' : null;
    }

    private function marcarEnRevision(PagoReportado $pago, string $motivo): void
    {
        $pago->forceFill([
            'estado' => EstadoPagoReportado::EnRevision,
            'motivo_revision' => mb_substr($motivo, 0, 255),
        ])->save();
    }
}
