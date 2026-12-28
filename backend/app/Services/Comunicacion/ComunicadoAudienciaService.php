<?php

namespace App\Services\Comunicacion;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Comunicacion\TipoAudiencia;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

/**
 * Resuelve la audiencia de un comunicado sobre cuentas activas
 * (`activated_at IS NOT NULL`, `suspended_at IS NULL`, sin bajas).
 */
class ComunicadoAudienciaService
{
    /**
     * @param  array<string, mixed>|null  $config
     * @return Builder<User>
     */
    public function queryDestinatarios(TipoAudiencia $tipo, ?array $config = null): Builder
    {
        $query = User::query()
            ->whereNull('suspended_at')
            ->whereNotNull('activated_at');

        return match ($tipo) {
            TipoAudiencia::Todos => $query,
            TipoAudiencia::Roles => $this->aplicarFiltroRoles($query, $config),
            TipoAudiencia::Plan => $this->aplicarFiltroPlan($query, $config),
            TipoAudiencia::Grado => $this->aplicarFiltroGrado($query, $config),
            TipoAudiencia::Seccion => $this->aplicarFiltroSecciones($query, $this->enteros($config['seccion_ids'] ?? [])),
        };
    }

    /**
     * @param  array<string, mixed>|null  $config
     * @return array{total: int, muestra: list<array{id: int, name: string, username: string}>}
     */
    public function previsualizar(TipoAudiencia $tipo, ?array $config = null): array
    {
        $query = $this->queryDestinatarios($tipo, $config);
        $total = (clone $query)->count();

        $muestra = $query
            ->orderBy('name')
            ->limit(10)
            ->get(['id', 'name', 'username'])
            ->map(fn (User $u) => [
                'id' => (int) $u->id,
                'name' => $u->name,
                'username' => $u->username,
            ])
            ->values()
            ->all();

        return [
            'total' => $total,
            'muestra' => $muestra,
        ];
    }

    /**
     * @param  Builder<User>  $query
     * @param  array<string, mixed>|null  $config
     * @return Builder<User>
     */
    private function aplicarFiltroRoles(Builder $query, ?array $config): Builder
    {
        $roles = array_values(array_filter(
            (array) ($config['roles'] ?? []),
            fn ($rol) => is_string($rol) && $rol !== '',
        ));

        if ($roles === []) {
            return $query->whereRaw('1 = 0');
        }

        return $query->whereHas('roles', fn (Builder $q) => $q->whereIn('name', $roles));
    }

    /**
     * @param  Builder<User>  $query
     * @param  array<string, mixed>|null  $config
     * @return Builder<User>
     */
    private function aplicarFiltroPlan(Builder $query, ?array $config): Builder
    {
        $planId = isset($config['plan_id']) ? (int) $config['plan_id'] : 0;
        $periodoId = $this->resolverPeriodoId($config);

        if ($planId <= 0 || $periodoId === null) {
            return $query->whereRaw('1 = 0');
        }

        $seccionIds = Seccion::query()
            ->where('periodo_escolar_id', $periodoId)
            ->where('activa', true)
            ->whereHas('grado', fn (Builder $q) => $q->where('plan_estudio_id', $planId))
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();

        return $this->aplicarFiltroSecciones($query, $seccionIds);
    }

    /**
     * @param  Builder<User>  $query
     * @param  array<string, mixed>|null  $config
     * @return Builder<User>
     */
    private function aplicarFiltroGrado(Builder $query, ?array $config): Builder
    {
        $gradoId = isset($config['grado_id']) ? (int) $config['grado_id'] : 0;
        $periodoId = $this->resolverPeriodoId($config);

        if ($gradoId <= 0 || $periodoId === null) {
            return $query->whereRaw('1 = 0');
        }

        $seccionIds = Seccion::query()
            ->where('periodo_escolar_id', $periodoId)
            ->where('activa', true)
            ->where('grado_id', $gradoId)
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();

        return $this->aplicarFiltroSecciones($query, $seccionIds);
    }

    /**
     * Incluye representantes de estudiantes con inscripción activa, docente guía
     * y profesores asignados a cualquiera de las secciones indicadas.
     *
     * @param  Builder<User>  $query
     * @param  list<int>  $seccionIds
     * @return Builder<User>
     */
    private function aplicarFiltroSecciones(Builder $query, array $seccionIds): Builder
    {
        if ($seccionIds === []) {
            return $query->whereRaw('1 = 0');
        }

        return $query->where(function (Builder $w) use ($seccionIds) {
            $w->whereHas('estudiantes.inscripciones', fn (Builder $q) => $q
                ->whereIn('seccion_id', $seccionIds)
                ->where('estado', EstadoInscripcion::Activa))
                ->orWhereHas('seccionesGuiadas', fn (Builder $q) => $q->whereIn('id', $seccionIds))
                ->orWhereHas('asignaciones', fn (Builder $q) => $q->whereIn('seccion_id', $seccionIds));
        });
    }

    /** @param  array<string, mixed>|null  $config */
    private function resolverPeriodoId(?array $config): ?int
    {
        if (isset($config['periodo_id']) && (int) $config['periodo_id'] > 0) {
            return (int) $config['periodo_id'];
        }

        $activo = PeriodoEscolar::query()->activo()->value('id');

        return $activo !== null ? (int) $activo : null;
    }

    /**
     * @return list<int>
     */
    private function enteros(mixed $valores): array
    {
        if (! is_array($valores)) {
            return [];
        }

        return array_values(array_unique(array_filter(
            array_map('intval', $valores),
            fn (int $id) => $id > 0,
        )));
    }
}
