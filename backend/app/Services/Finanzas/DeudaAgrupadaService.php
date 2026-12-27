<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\Moneda;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\TasaCambio;
use App\Support\Dinero;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

/**
 * Consulta agrupada de deudas por estudiante/representante para facilitar
 * el seguimiento de meses atrasados y por vencer (orden cronológico).
 */
class DeudaAgrupadaService
{
    public function __construct(private readonly DeudaService $deudas) {}

    /**
     * @param  array<string, mixed>  $filtros
     * @return array{items: list<array<string, mixed>>, paginado: LengthAwarePaginator}
     */
    public function porEstudiante(array $filtros = [], int $perPage = 25): array
    {
        $base = $this->deudas->construirConsulta($filtros);

        $sub = (clone $base)
            ->selectRaw('estudiante_id, representante_id, COUNT(*) as deudas_count, MIN(fecha_vencimiento) as primera_vencimiento')
            ->groupBy('estudiante_id', 'representante_id');

        $paginado = DB::query()
            ->fromSub($sub, 'grupos')
            ->orderBy('primera_vencimiento')
            ->orderBy('estudiante_id')
            ->orderBy('representante_id')
            ->paginate($perPage);

        $pares = $paginado->items();
        if ($pares === []) {
            return ['items' => [], 'paginado' => $paginado];
        }

        $diasGracia = ConfiguracionFinanzas::actual()->dias_gracia_mora;
        $tasa = TasaCambio::vigente('USD')?->tasa_x10000;

        $registros = (clone $base)
            ->where(function ($w) use ($pares): void {
                foreach ($pares as $par) {
                    $estId = $par->estudiante_id !== null ? (int) $par->estudiante_id : null;
                    $repId = (int) $par->representante_id;
                    $w->orWhere(function ($subW) use ($estId, $repId): void {
                        if ($estId === null) {
                            $subW->whereNull('estudiante_id')->where('representante_id', $repId);
                        } else {
                            $subW->where('estudiante_id', $estId)->where('representante_id', $repId);
                        }
                    });
                }
            })
            ->with([
                'estudiante:id,cedula,nacionalidad,nombres,apellidos,becado',
                'representante:id,name,username,email',
            ])
            ->orderBy('fecha_vencimiento')
            ->orderBy('id')
            ->get()
            ->groupBy(fn (Deuda $d) => $this->claveGrupo($d->estudiante_id, $d->representante_id));

        $items = [];
        foreach ($pares as $par) {
            $estId = $par->estudiante_id !== null ? (int) $par->estudiante_id : null;
            $repId = (int) $par->representante_id;
            $clave = $this->claveGrupo($estId, $repId);
            $lista = $registros->get($clave, collect());
            /** @var Deuda|null $primera */
            $primera = $lista->first();
            if ($primera === null) {
                continue;
            }

            $abiertas = 0;
            $vencidas = 0;
            $pagadas = 0;
            $saldoUsd = 0;
            $saldoVes = 0;
            $detalle = [];

            foreach ($lista as $d) {
                $esAbierta = in_array($d->estado, [EstadoDeuda::Pendiente, EstadoDeuda::Parcial], true);
                $esVencida = $d->estaVencida($diasGracia);
                $saldo = $d->saldoPendienteCentavos();

                if ($esAbierta) {
                    $abiertas++;
                    if ($d->moneda === Moneda::Ves) {
                        $saldoVes += $saldo;
                    } else {
                        $saldoUsd += $saldo;
                    }
                }
                if ($esVencida) {
                    $vencidas++;
                }
                if ($d->estado === EstadoDeuda::Pagada) {
                    $pagadas++;
                }

                $detalle[] = [
                    'id' => $d->id,
                    'lote_id' => $d->lote_id,
                    'tipo' => $d->tipo->value,
                    'descripcion' => $d->descripcion,
                    'mes_correspondiente' => $d->mes_correspondiente,
                    'moneda' => $d->moneda->value,
                    'monto' => Dinero::aDecimal($d->monto_centavos),
                    'saldo_pendiente' => Dinero::aDecimal($saldo),
                    'saldo_pendiente_centavos' => $saldo,
                    'estado' => $d->estado->value,
                    'vencida' => $esVencida,
                    'fecha_vencimiento' => $d->fecha_vencimiento->toDateString(),
                ];
            }

            $equivVes = ($saldoUsd > 0 && $tasa !== null) ? Dinero::usdAVes($saldoUsd, $tasa) : null;

            $items[] = [
                'clave' => $clave,
                'estudiante' => $primera->estudiante ? [
                    'id' => $primera->estudiante->id,
                    'cedula' => $primera->estudiante->nacionalidad->value.'-'.$primera->estudiante->cedula,
                    'nombre' => $primera->estudiante->nombreCompleto(),
                    'becado' => (bool) $primera->estudiante->becado,
                ] : null,
                'representante' => $primera->representante ? [
                    'id' => $primera->representante->id,
                    'name' => $primera->representante->name,
                    'username' => $primera->representante->username,
                    'email' => $primera->representante->email,
                ] : null,
                'deudas_count' => $lista->count(),
                'abiertas_count' => $abiertas,
                'vencidas_count' => $vencidas,
                'pagadas_count' => $pagadas,
                'saldo_pendiente_usd_centavos' => $saldoUsd,
                'saldo_pendiente_usd' => Dinero::aDecimal($saldoUsd),
                'saldo_pendiente_ves_centavos' => $saldoVes,
                'saldo_pendiente_ves' => Dinero::aDecimal($saldoVes),
                'equivalente_ves_centavos' => $equivVes,
                'equivalente_ves' => $equivVes !== null ? Dinero::aDecimal($equivVes) : null,
                'primera_vencimiento' => $primera->fecha_vencimiento->toDateString(),
                'deudas' => $detalle,
            ];
        }

        return ['items' => $items, 'paginado' => $paginado];
    }

    private function claveGrupo(?int $estudianteId, int $representanteId): string
    {
        return $estudianteId !== null ? "e-{$estudianteId}" : "r-{$representanteId}";
    }
}
