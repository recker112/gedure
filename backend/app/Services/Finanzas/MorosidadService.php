<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\AlcanceBloqueo;
use App\Enums\Finanzas\EstadoDeuda;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\ExencionMorosidad;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Support\Dinero;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Evaluación de morosidad, bloqueo de boletas/notas y exenciones temporales
 * (docs/fases/fase-5-finanzas.md §3.9 y §4.5).
 */
class MorosidadService
{
    /** @return array<string, mixed> */
    public function estadoBloqueo(
        Estudiante $estudiante,
        ?ConfiguracionFinanzas $config = null,
        ?CarbonInterface $hoy = null,
    ): array {
        $config ??= ConfiguracionFinanzas::actual();
        $fechaHoy = $this->fechaEscolar($hoy);
        $limiteVencida = $fechaHoy->subDays(max(0, $config->dias_gracia_mora))->toDateString();

        $exencion = ExencionMorosidad::query()
            ->where('estudiante_id', $estudiante->id)
            ->activas($fechaHoy)
            ->orderByDesc('id')
            ->first();

        $deudasVencidas = $this->deudasVencidasParaEstudiante($estudiante, $config, $limiteVencida);
        $usd = 0;
        $ves = 0;
        foreach ($deudasVencidas as $d) {
            $saldo = max(0, $d->monto_centavos - $d->pagado_centavos);
            if ($d->moneda->value === 'VES') {
                $ves += $saldo;
            } else {
                $usd += $saldo;
            }
        }

        $conteo = $deudasVencidas->count();
        $bloqueada = $config->bloquear_boletas_por_mora
            && $exencion === null
            && $conteo >= $config->umbral_deudas_vencidas_bloqueo;

        $mensaje = $bloqueada
            ? (filled($config->mensaje_bloqueo_boleta) ? trim((string) $config->mensaje_bloqueo_boleta) : __('finanzas.boleta_bloqueada_morosidad'))
            : null;

        return [
            'bloqueada' => $bloqueada,
            'mensaje' => $mensaje,
            'deudas_vencidas_count' => $conteo,
            'monto_vencido_usd_centavos' => $usd,
            'monto_vencido_usd' => Dinero::aDecimal($usd),
            'monto_vencido_ves_centavos' => $ves,
            'monto_vencido_ves' => Dinero::aDecimal($ves),
            'exencion_activa' => $exencion !== null ? [
                'id' => $exencion->id,
                'hasta_fecha' => $exencion->hasta_fecha?->toDateString(),
                'motivo' => $exencion->motivo,
            ] : null,
        ];
    }

    /**
     * Calcula en lote qué estudiantes tienen boleta/notas retenidas (sin N+1).
     *
     * @param  list<int>  $estudianteIds
     * @return array<int, bool>
     */
    public function bloqueadosParaEstudiantes(array $estudianteIds, ?ConfiguracionFinanzas $config = null): array
    {
        $ids = array_values(array_unique(array_filter(array_map('intval', $estudianteIds), fn (int $id) => $id > 0)));
        if ($ids === []) {
            return [];
        }

        $config ??= ConfiguracionFinanzas::actual();
        $resultado = array_fill_keys($ids, false);

        if (! $config->bloquear_boletas_por_mora) {
            return $resultado;
        }

        $fechaHoy = $this->fechaEscolar();
        $limiteVencida = $fechaHoy->subDays(max(0, $config->dias_gracia_mora))->toDateString();

        $exentos = ExencionMorosidad::query()
            ->whereIn('estudiante_id', $ids)
            ->activas($fechaHoy)
            ->pluck('estudiante_id')
            ->flip()
            ->all();

        $umbral = max(1, $config->umbral_deudas_vencidas_bloqueo);

        if ($config->bloquear_alcance === AlcanceBloqueo::Estudiante) {
            $conteos = Deuda::query()
                ->selectRaw('estudiante_id, COUNT(*) as total')
                ->whereIn('estudiante_id', $ids)
                ->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value])
                ->whereDate('fecha_vencimiento', '<', $limiteVencida)
                ->groupBy('estudiante_id')
                ->pluck('total', 'estudiante_id');

            foreach ($ids as $estId) {
                $resultado[$estId] = ! isset($exentos[$estId]) && ((int) ($conteos[$estId] ?? 0)) >= $umbral;
            }

            return $resultado;
        }

        // Alcance = representante: si el representante principal (o vinculado sin principal) alcanza el umbral, bloquea.
        $pivotes = DB::table('estudiante_representante')
            ->whereIn('estudiante_id', $ids)
            ->get(['estudiante_id', 'user_id', 'principal'])
            ->groupBy('estudiante_id');

        $repPorEstudiante = [];
        $todosReps = [];
        foreach ($ids as $estId) {
            $filas = $pivotes->get($estId, collect());
            $principal = $filas->first(fn ($f) => (bool) $f->principal);
            $reps = $principal !== null ? [(int) $principal->user_id] : $filas->pluck('user_id')->map(fn ($v) => (int) $v)->all();
            $repPorEstudiante[$estId] = $reps;
            foreach ($reps as $r) {
                $todosReps[$r] = true;
            }
        }

        if ($todosReps === []) {
            return $resultado;
        }

        $conteosPorRep = Deuda::query()
            ->selectRaw('representante_id, COUNT(*) as total')
            ->whereIn('representante_id', array_keys($todosReps))
            ->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value])
            ->whereDate('fecha_vencimiento', '<', $limiteVencida)
            ->groupBy('representante_id')
            ->pluck('total', 'representante_id');

        foreach ($ids as $estId) {
            if (isset($exentos[$estId])) {
                continue;
            }
            $totalVencidas = 0;
            foreach ($repPorEstudiante[$estId] as $repId) {
                $totalVencidas += (int) ($conteosPorRep[$repId] ?? 0);
            }
            $resultado[$estId] = $totalVencidas >= $umbral;
        }

        return $resultado;
    }

    /**
     * Listado paginado de estudiantes con deudas vencidas para administración.
     *
     * @param  array<string, mixed>  $filtros
     * @return array{config: ConfiguracionFinanzas, paginado: LengthAwarePaginator<int, Estudiante>, filas: list<array<string, mixed>>}
     */
    public function listarMorosos(array $filtros = [], int $perPage = 25): array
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

    public function otorgarExencion(Estudiante $estudiante, ?string $hastaFecha, string $motivo, User $actor): ExencionMorosidad
    {
        if ($hastaFecha !== null && $hastaFecha < $this->fechaEscolar()->toDateString()) {
            throw ValidationException::withMessages(['hasta_fecha' => [__('finanzas.exencion_fecha_pasada')]]);
        }

        return ExencionMorosidad::query()->create([
            'estudiante_id' => $estudiante->id,
            'hasta_fecha' => $hastaFecha,
            'motivo' => trim($motivo),
            'otorgada_por' => $actor->id,
        ])->load(['estudiante:id,cedula,nacionalidad,nombres,apellidos', 'otorgadaPor:id,name,username']);
    }

    public function revocarExencion(ExencionMorosidad $exencion, User $actor): ExencionMorosidad
    {
        if ($exencion->revocada_at !== null) {
            throw ValidationException::withMessages(['exencion' => [__('finanzas.exencion_ya_revocada')]]);
        }

        $exencion->forceFill([
            'revocada_por' => $actor->id,
            'revocada_at' => now(),
        ])->save();

        return $exencion->fresh(['estudiante:id,cedula,nacionalidad,nombres,apellidos', 'otorgadaPor:id,name,username', 'revocadaPor:id,name,username']);
    }

    private function fechaEscolar(?CarbonInterface $hoy = null): CarbonImmutable
    {
        $tz = (string) config('app.school_timezone', 'America/Caracas');

        return $hoy !== null
            ? CarbonImmutable::instance($hoy)->setTimezone($tz)->startOfDay()
            : CarbonImmutable::now($tz)->startOfDay();
    }

    /** @return Collection<int, Deuda> */
    private function deudasVencidasParaEstudiante(Estudiante $estudiante, ConfiguracionFinanzas $config, string $limiteVencida)
    {
        $query = Deuda::query()
            ->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value])
            ->whereDate('fecha_vencimiento', '<', $limiteVencida);

        if ($config->bloquear_alcance === AlcanceBloqueo::Estudiante) {
            return $query->where('estudiante_id', $estudiante->id)->get(['moneda', 'monto_centavos', 'pagado_centavos']);
        }

        $principal = $estudiante->representantePrincipal();
        $repIds = $principal !== null
            ? [$principal->id]
            : $estudiante->representantes()->pluck('users.id')->all();

        if ($repIds === []) {
            return $query->whereRaw('1 = 0')->get(['moneda', 'monto_centavos', 'pagado_centavos']);
        }

        return $query->whereIn('representante_id', $repIds)->get(['moneda', 'monto_centavos', 'pagado_centavos']);
    }
}
