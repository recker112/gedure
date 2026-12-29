<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\AlcanceBloqueo;
use App\Enums\Finanzas\EstadoDeuda;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Usuarios\Estudiante;
use App\Support\Dinero;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

/**
 * Listado paginado de estudiantes con deudas vencidas para administración.
 */
class ListadoMorososService
{
    /**
     * @param  array<string, mixed>  $filtros
     * @return array{config: ConfiguracionFinanzas, paginado: LengthAwarePaginator<int, Estudiante>, filas: list<array<string, mixed>>}
     */
    public function listar(array $filtros = [], int $perPage = 25): array
    {
        $config = ConfiguracionFinanzas::actual();
        $fechaHoy = $this->fechaEscolar();
        $limiteVencida = $fechaHoy->subDays(max(0, $config->dias_gracia_mora))->toDateString();
        $esPorRepresentante = $config->bloquear_alcance === AlcanceBloqueo::Representante;

        $query = Estudiante::query()
            ->with([
                'representantes',
                'inscripcionActual.seccion.grado.planEstudio',
                'exencionesMorosidad' => fn ($q) => $q->activas($fechaHoy)->with('otorgadaPor:id,name,username')->orderByDesc('id'),
            ])
            ->orderBy('apellidos')
            ->orderBy('nombres');

        if ($esPorRepresentante) {
            $idsAfectados = $this->estudiantesConRepresentanteMoroso($limiteVencida);
            $query->when(
                $idsAfectados === [],
                fn ($q) => $q->whereRaw('1 = 0'),
                fn ($q) => $q->whereIn('id', $idsAfectados),
            );
        } else {
            $query->whereHas('deudas', fn ($q) => $q
                ->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value])
                ->whereDate('fecha_vencimiento', '<', $limiteVencida))
                ->with(['deudas' => fn ($q) => $q
                    ->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value])
                    ->whereDate('fecha_vencimiento', '<', $limiteVencida)]);
        }

        if (! empty($filtros['search']) && is_string($filtros['search'])) {
            $query->buscar($filtros['search']);
        }

        $estado = (string) ($filtros['estado'] ?? '');
        if ($estado === 'exenta') {
            $query->whereHas('exencionesMorosidad', fn ($q) => $q->activas($fechaHoy));
        } elseif ($estado === 'retenida') {
            $query->whereDoesntHave('exencionesMorosidad', fn ($q) => $q->activas($fechaHoy));
        }

        $paginado = $query->paginate($perPage);
        $deudasPorRep = $esPorRepresentante
            ? $this->deudasVencidasPorRepresentante($paginado->items(), $limiteVencida)
            : collect();
        $filas = [];

        foreach ($paginado->items() as $est) {
            $deudasEst = $esPorRepresentante
                ? $this->deudasEfectivasDeEstudiante($est, $deudasPorRep)
                : $est->deudas;

            $usd = 0;
            $ves = 0;
            foreach ($deudasEst as $d) {
                $saldo = max(0, $d->monto_centavos - $d->pagado_centavos);
                if ($d->moneda->value === 'VES') {
                    $ves += $saldo;
                } else {
                    $usd += $saldo;
                }
            }

            $exencion = $est->exencionesMorosidad->first();
            $conteo = $deudasEst->count();
            $bloqueada = $config->bloquear_boletas_por_mora && $exencion === null && $conteo >= $config->umbral_deudas_vencidas_bloqueo;
            $principal = $est->representantePrincipal();
            $insc = $est->inscripcionActual;

            $filas[] = [
                'estudiante_id' => $est->id,
                'cedula' => $est->nacionalidad->value.'-'.$est->cedula,
                'nombre' => $est->nombreCompleto(),
                'seccion' => $insc !== null ? $insc->seccion->grado->nombre.' '.$insc->seccion->letra : null,
                'representante' => $principal !== null ? [
                    'id' => $principal->id,
                    'name' => $principal->name,
                    'username' => $principal->username,
                ] : null,
                'deudas_vencidas_count' => $conteo,
                'monto_vencido_usd_centavos' => $usd,
                'monto_vencido_usd' => Dinero::aDecimal($usd),
                'monto_vencido_ves_centavos' => $ves,
                'monto_vencido_ves' => Dinero::aDecimal($ves),
                'bloqueada' => $bloqueada,
                'exencion_activa' => $exencion !== null ? [
                    'id' => $exencion->id,
                    'hasta_fecha' => $exencion->hasta_fecha?->toDateString(),
                    'motivo' => $exencion->motivo,
                    'otorgada_por' => $exencion->otorgadaPor?->name,
                    'created_at' => $exencion->created_at?->toJSON(),
                ] : null,
            ];
        }

        return ['config' => $config, 'paginado' => $paginado, 'filas' => $filas];
    }

    /** @return list<int> */
    private function estudiantesConRepresentanteMoroso(string $limiteVencida): array
    {
        $repsMorosos = Deuda::query()
            ->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value])
            ->whereDate('fecha_vencimiento', '<', $limiteVencida)
            ->distinct()
            ->pluck('representante_id')
            ->map(fn ($v) => (int) $v)
            ->flip()
            ->all();

        if ($repsMorosos === []) {
            return [];
        }

        $candidatos = DB::table('estudiante_representante')
            ->whereIn('user_id', array_keys($repsMorosos))
            ->distinct()
            ->pluck('estudiante_id')
            ->all();

        if ($candidatos === []) {
            return [];
        }

        $pivotes = DB::table('estudiante_representante')
            ->whereIn('estudiante_id', $candidatos)
            ->get(['estudiante_id', 'user_id', 'principal'])
            ->groupBy('estudiante_id');

        $ids = [];
        foreach ($pivotes as $estId => $filas) {
            $principal = $filas->first(fn ($f) => (bool) $f->principal);
            $efectivos = $principal !== null ? [(int) $principal->user_id] : $filas->pluck('user_id')->map(fn ($v) => (int) $v)->all();
            foreach ($efectivos as $repId) {
                if (isset($repsMorosos[$repId])) {
                    $ids[] = (int) $estId;
                    break;
                }
            }
        }

        return $ids;
    }

    /** @param list<Estudiante> $estudiantes */
    private function deudasVencidasPorRepresentante(array $estudiantes, string $limiteVencida)
    {
        $repIds = [];
        foreach ($estudiantes as $est) {
            $principal = $est->representantePrincipal();
            $efectivos = $principal !== null ? [$principal->id] : $est->representantes->pluck('id')->all();
            foreach ($efectivos as $repId) {
                $repIds[$repId] = true;
            }
        }

        if ($repIds === []) {
            return collect();
        }

        return Deuda::query()
            ->whereIn('representante_id', array_keys($repIds))
            ->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value])
            ->whereDate('fecha_vencimiento', '<', $limiteVencida)
            ->get(['id', 'representante_id', 'moneda', 'monto_centavos', 'pagado_centavos'])
            ->groupBy('representante_id');
    }

    private function deudasEfectivasDeEstudiante(Estudiante $est, $deudasPorRep)
    {
        $principal = $est->representantePrincipal();
        $efectivos = $principal !== null ? [$principal->id] : $est->representantes->pluck('id')->all();

        return collect($efectivos)
            ->flatMap(fn (int $repId) => $deudasPorRep->get($repId, collect()))
            ->unique('id')
            ->values();
    }

    private function fechaEscolar(?CarbonInterface $hoy = null): CarbonImmutable
    {
        $tz = (string) config('app.school_timezone', 'America/Caracas');

        return $hoy !== null
            ? CarbonImmutable::instance($hoy)->setTimezone($tz)->startOfDay()
            : CarbonImmutable::now($tz)->startOfDay();
    }
}
