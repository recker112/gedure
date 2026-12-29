<?php

namespace App\Services\Preseleccion;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Preseleccion\EstadoSolicitud;
use App\Enums\Role;
use App\Models\Academico\Seccion;
use App\Models\Preseleccion\ConvocatoriaCupo;
use App\Models\Preseleccion\SolicitudPreseleccion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

/**
 * Consultas de lectura, listado paginado con resumen de estados y detalle
 * enriquecido (coincidencias, cupos y secciones) para solicitudes de preselección.
 */
class SolicitudAdminConsultaService
{
    /**
     * @param  array<string, mixed>  $filtros
     * @return Builder<SolicitudPreseleccion>
     */
    public function consultaFiltrada(array $filtros, bool $incluirEstado = true): Builder
    {
        $query = SolicitudPreseleccion::query()
            ->with([
                'convocatoria:id,titulo,periodo_escolar_id',
                'convocatoria.periodoEscolar:id,nombre,estado',
                'grado.planEstudio',
                'revisadoPor:id,name,username',
                'representanteUser:id,name,username,email',
                'estudiante:id,cedula,nombres,apellidos',
                'inscripcion.seccion',
            ]);

        if (filled($filtros['convocatoria_id'] ?? null)) {
            $query->where('convocatoria_id', (int) $filtros['convocatoria_id']);
        }

        if (filled($filtros['grado_id'] ?? null)) {
            $query->where('grado_id', (int) $filtros['grado_id']);
        }

        if (filled($filtros['plan_estudio_id'] ?? null)) {
            $planId = (int) $filtros['plan_estudio_id'];
            $query->whereHas('grado', fn (Builder $g) => $g->where('plan_estudio_id', $planId));
        }

        if ($incluirEstado && filled($filtros['estado'] ?? null)) {
            $query->where('estado', $filtros['estado']);
        }

        if (filled($filtros['search'] ?? null)) {
            $like = '%'.addcslashes(trim((string) $filtros['search']), '\\%_').'%';
            $query->where(fn (Builder $w) => $w
                ->where('codigo', 'like', $like)
                ->orWhere('aspirante_nombres', 'like', $like)
                ->orWhere('aspirante_apellidos', 'like', $like)
                ->orWhere('aspirante_cedula', 'like', $like)
                ->orWhere('representante_nombre', 'like', $like)
                ->orWhere('representante_cedula', 'like', $like)
                ->orWhere('representante_email', 'like', $like));
        }

        return $query
            ->orderByDesc('created_at')
            ->orderByDesc('id');
    }

    /**
     * @param  array<string, mixed>  $filtros
     * @return array{page: LengthAwarePaginator, resumen_estados: array<string, int>}
     */
    public function listar(array $filtros, int $perPage = 15): array
    {
        $page = $this->consultaFiltrada($filtros)->paginate($perPage);

        $conteos = $this->consultaFiltrada($filtros, incluirEstado: false)
            ->reorder()
            ->setEagerLoads([])
            ->selectRaw('estado, COUNT(*) as total')
            ->groupBy('estado')
            ->pluck('total', 'estado')
            ->all();

        $resumenEstados = [];
        foreach (EstadoSolicitud::cases() as $estado) {
            $resumenEstados[$estado->value] = (int) ($conteos[$estado->value] ?? 0);
        }

        return [
            'page' => $page,
            'resumen_estados' => $resumenEstados,
        ];
    }

    public function detalle(SolicitudPreseleccion $solicitud): SolicitudPreseleccion
    {
        $solicitud->load([
            'convocatoria:id,titulo,periodo_escolar_id',
            'convocatoria.periodoEscolar:id,nombre,estado',
            'grado.planEstudio',
            'revisadoPor:id,name,username',
            'representanteUser:id,name,username,email',
            'estudiante:id,cedula,nombres,apellidos',
            'inscripcion.seccion',
        ]);

        $representante = User::withTrashed()
            ->where('username', $solicitud->representante_cedula)
            ->first();

        $correoOtraCuenta = User::withTrashed()
            ->where('email', $solicitud->representante_email)
            ->when($representante !== null, fn (Builder $q) => $q->whereKeyNot($representante->id))
            ->first();

        $estudianteExistente = $solicitud->aspirante_cedula !== null
            ? Estudiante::query()->where('cedula', $solicitud->aspirante_cedula)->first()
            : null;

        $coincidencias = [
            'representante_existente' => $representante !== null ? [
                'id' => $representante->id,
                'name' => $representante->name,
                'username' => $representante->username,
                'email' => $representante->email,
                'estado' => $representante->estado()->value,
                'tiene_rol_representante' => $representante->hasRole(Role::Representante),
                'trashed' => $representante->trashed(),
                'suspended' => $representante->isSuspended(),
            ] : null,
            'correo_en_otra_cuenta' => $correoOtraCuenta !== null ? [
                'id' => $correoOtraCuenta->id,
                'name' => $correoOtraCuenta->name,
                'username' => $correoOtraCuenta->username,
                'email' => $correoOtraCuenta->email,
            ] : null,
            'estudiante_existente' => $estudianteExistente !== null ? [
                'id' => $estudianteExistente->id,
                'cedula' => $estudianteExistente->cedula,
                'nombres' => $estudianteExistente->nombres,
                'apellidos' => $estudianteExistente->apellidos,
                'estado' => $estudianteExistente->estado->value,
            ] : null,
        ];

        $seccionesDisponibles = Seccion::query()
            ->where('periodo_escolar_id', $solicitud->convocatoria->periodo_escolar_id)
            ->where('grado_id', $solicitud->grado_id)
            ->where('activa', true)
            ->withCount([
                'inscripciones as inscripciones_activas_count' => fn (Builder $q) => $q->where('estado', EstadoInscripcion::Activa->value),
            ])
            ->orderBy('letra')
            ->get()
            ->map(fn (Seccion $seccion) => [
                'id' => $seccion->id,
                'letra' => $seccion->letra,
                'codigo' => $seccion->codigo,
                'capacidad' => $seccion->capacidad,
                'inscripciones_activas_count' => (int) ($seccion->inscripciones_activas_count ?? 0),
            ])
            ->values()
            ->all();

        $cupo = ConvocatoriaCupo::query()
            ->where('convocatoria_id', $solicitud->convocatoria_id)
            ->where('grado_id', $solicitud->grado_id)
            ->first();

        $aceptadas = SolicitudPreseleccion::query()
            ->where('convocatoria_id', $solicitud->convocatoria_id)
            ->where('grado_id', $solicitud->grado_id)
            ->where('estado', EstadoSolicitud::Aceptada->value)
            ->count();

        $limiteCupos = $cupo?->cupos;
        $cupoInfo = [
            'cupos' => $limiteCupos,
            'activo' => (bool) ($cupo?->activo ?? false),
            'aceptadas' => $aceptadas,
            'disponible' => $limiteCupos === null ? null : max(0, $limiteCupos - $aceptadas),
        ];

        $solicitud->setAttribute('coincidencias', $coincidencias);
        $solicitud->setAttribute('secciones_disponibles', $seccionesDisponibles);
        $solicitud->setAttribute('cupo_info', $cupoInfo);

        return $solicitud;
    }
}
