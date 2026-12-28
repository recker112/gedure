<?php

namespace App\Services\Preseleccion;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Preseleccion\EstadoSolicitud;
use App\Enums\Role;
use App\Enums\Usuarios\Nacionalidad;
use App\Mail\Preseleccion\SolicitudCitadaMail;
use App\Mail\Preseleccion\SolicitudEstadoActualizadoMail;
use App\Mail\Preseleccion\SolicitudRechazadaMail;
use App\Models\Academico\Seccion;
use App\Models\Preseleccion\ConvocatoriaCupo;
use App\Models\Preseleccion\SolicitudPreseleccion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

/**
 * Bandeja administrativa de solicitudes de preselección: filtros, detalle con
 * coincidencias/cupos/secciones, edición previa, transiciones de estado, citas,
 * rechazo y eliminación lógica (docs/fases/fase-8-preseleccion.md §5.2, §6.2).
 */
class SolicitudAdminService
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

    /** @param  array<string, mixed>  $datos */
    public function actualizar(SolicitudPreseleccion $solicitud, array $datos, User $actor): SolicitudPreseleccion
    {
        return DB::transaction(function () use ($solicitud, $datos, $actor) {
            $solicitud = SolicitudPreseleccion::query()->whereKey($solicitud->id)->lockForUpdate()->firstOrFail();

            if ($solicitud->estado->esTerminal()) {
                $this->fallar('preseleccion.solicitud_terminal_no_editable');
            }

            if (array_key_exists('grado_id', $datos) && (int) $datos['grado_id'] !== (int) $solicitud->grado_id) {
                $pertenece = ConvocatoriaCupo::query()
                    ->where('convocatoria_id', $solicitud->convocatoria_id)
                    ->where('grado_id', (int) $datos['grado_id'])
                    ->exists();

                if (! $pertenece) {
                    $this->fallar('preseleccion.solicitud_grado_no_convocatoria');
                }
            }

            if (array_key_exists('aspirante_cedula', $datos) && filled($datos['aspirante_cedula'])) {
                $cedulaNueva = (string) $datos['aspirante_cedula'];
                $duplicada = SolicitudPreseleccion::query()
                    ->where('convocatoria_id', $solicitud->convocatoria_id)
                    ->where('aspirante_cedula', $cedulaNueva)
                    ->whereIn('estado', EstadoSolicitud::activas())
                    ->whereKeyNot($solicitud->id)
                    ->exists();

                if ($duplicada) {
                    $this->fallar('preseleccion.solicitud_duplicada_activa');
                }
            }

            $nacionalidad = (string) ($datos['aspirante_nacionalidad'] ?? $solicitud->aspirante_nacionalidad->value);
            if ($nacionalidad === Nacionalidad::Extranjera->value) {
                $datos['aspirante_estado_nacimiento'] = null;
            }

            $datos['revisado_por'] = $actor->id;
            $solicitud->fill($datos)->save();

            return $this->detalle($solicitud);
        });
    }

    /** @param  array<string, mixed>  $datos */
    public function cambiarEstado(SolicitudPreseleccion $solicitud, array $datos, User $actor): SolicitudPreseleccion
    {
        return DB::transaction(function () use ($solicitud, $datos, $actor) {
            $solicitud = SolicitudPreseleccion::query()
                ->with(['convocatoria', 'grado.planEstudio'])
                ->whereKey($solicitud->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($solicitud->estado->esTerminal()) {
                $this->fallar('preseleccion.solicitud_terminal_no_transicionable');
            }

            $nuevoEstado = EstadoSolicitud::from((string) $datos['estado']);
            $cambios = [
                'estado' => $nuevoEstado,
                'revisado_por' => $actor->id,
            ];

            if (array_key_exists('mensaje_representante', $datos)) {
                $cambios['mensaje_representante'] = filled($datos['mensaje_representante'])
                    ? trim((string) $datos['mensaje_representante'])
                    : null;
            }

            if (array_key_exists('observaciones_internas', $datos)) {
                $cambios['observaciones_internas'] = filled($datos['observaciones_internas'])
                    ? trim((string) $datos['observaciones_internas'])
                    : null;
            }

            if ($nuevoEstado === EstadoSolicitud::Cancelada) {
                $cambios['resuelta_at'] = now();
            }

            $solicitud->forceFill($cambios)->save();

            if ((bool) ($datos['enviar_correo'] ?? false)) {
                $gradoEtiqueta = $this->etiquetaGrado($solicitud);
                $urlConsulta = rtrim((string) config('app.frontend_url'), '/').'/preseleccion/consultar';

                Mail::to($solicitud->representante_email)->queue((new SolicitudEstadoActualizadoMail(
                    codigo: $solicitud->codigo,
                    convocatoriaTitulo: $solicitud->convocatoria->titulo,
                    gradoNombre: $gradoEtiqueta,
                    aspiranteNombre: $solicitud->nombreCompletoAspirante(),
                    representanteNombre: $solicitud->representante_nombre,
                    estadoLabel: $nuevoEstado->label(),
                    mensajeRepresentante: $solicitud->mensaje_representante,
                    urlConsulta: $urlConsulta,
                ))->afterCommit());
            }

            return $this->detalle($solicitud);
        });
    }

    /** @param  array<string, mixed>  $datos */
    public function citar(SolicitudPreseleccion $solicitud, array $datos, User $actor): SolicitudPreseleccion
    {
        return DB::transaction(function () use ($solicitud, $datos, $actor) {
            $solicitud = SolicitudPreseleccion::query()
                ->with(['convocatoria', 'grado.planEstudio'])
                ->whereKey($solicitud->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($solicitud->estado->esTerminal()) {
                $this->fallar('preseleccion.solicitud_terminal_no_transicionable');
            }

            $citaAt = Carbon::parse((string) $datos['cita_at'])->utc();
            $cambios = [
                'estado' => EstadoSolicitud::Citado,
                'cita_at' => $citaAt,
                'cita_lugar' => trim((string) $datos['cita_lugar']),
                'cita_notas' => filled($datos['cita_notas'] ?? null) ? trim((string) $datos['cita_notas']) : null,
                'revisado_por' => $actor->id,
            ];

            if (array_key_exists('mensaje_representante', $datos)) {
                $cambios['mensaje_representante'] = filled($datos['mensaje_representante'])
                    ? trim((string) $datos['mensaje_representante'])
                    : null;
            }

            if (array_key_exists('observaciones_internas', $datos)) {
                $cambios['observaciones_internas'] = filled($datos['observaciones_internas'])
                    ? trim((string) $datos['observaciones_internas'])
                    : null;
            }

            $solicitud->forceFill($cambios)->save();

            if ((bool) ($datos['enviar_correo'] ?? true)) {
                $gradoEtiqueta = $this->etiquetaGrado($solicitud);
                $fechaFormateada = $citaAt->copy()
                    ->setTimezone((string) config('app.school_timezone'))
                    ->format('d/m/Y h:i A');
                $urlConsulta = rtrim((string) config('app.frontend_url'), '/').'/preseleccion/consultar';

                Mail::to($solicitud->representante_email)->queue((new SolicitudCitadaMail(
                    codigo: $solicitud->codigo,
                    convocatoriaTitulo: $solicitud->convocatoria->titulo,
                    gradoNombre: $gradoEtiqueta,
                    aspiranteNombre: $solicitud->nombreCompletoAspirante(),
                    representanteNombre: $solicitud->representante_nombre,
                    citaFechaFormateada: $fechaFormateada,
                    citaLugar: (string) $solicitud->cita_lugar,
                    citaNotas: $solicitud->cita_notas,
                    mensajeRepresentante: $solicitud->mensaje_representante,
                    urlConsulta: $urlConsulta,
                ))->afterCommit());
            }

            return $this->detalle($solicitud);
        });
    }

    /** @param  array<string, mixed>  $datos */
    public function rechazar(SolicitudPreseleccion $solicitud, array $datos, User $actor): SolicitudPreseleccion
    {
        return DB::transaction(function () use ($solicitud, $datos, $actor) {
            $solicitud = SolicitudPreseleccion::query()
                ->with(['convocatoria', 'grado.planEstudio'])
                ->whereKey($solicitud->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($solicitud->estado->esTerminal()) {
                $this->fallar('preseleccion.solicitud_terminal_no_transicionable');
            }

            $mensaje = trim((string) $datos['mensaje_representante']);
            $cambios = [
                'estado' => EstadoSolicitud::Rechazada,
                'mensaje_representante' => $mensaje,
                'revisado_por' => $actor->id,
                'resuelta_at' => now(),
            ];

            if (array_key_exists('observaciones_internas', $datos)) {
                $cambios['observaciones_internas'] = filled($datos['observaciones_internas'])
                    ? trim((string) $datos['observaciones_internas'])
                    : null;
            }

            $solicitud->forceFill($cambios)->save();

            if ((bool) ($datos['enviar_correo'] ?? true)) {
                $gradoEtiqueta = $this->etiquetaGrado($solicitud);
                $urlConsulta = rtrim((string) config('app.frontend_url'), '/').'/preseleccion/consultar';

                Mail::to($solicitud->representante_email)->queue((new SolicitudRechazadaMail(
                    codigo: $solicitud->codigo,
                    convocatoriaTitulo: $solicitud->convocatoria->titulo,
                    gradoNombre: $gradoEtiqueta,
                    aspiranteNombre: $solicitud->nombreCompletoAspirante(),
                    representanteNombre: $solicitud->representante_nombre,
                    mensajeRepresentante: $mensaje,
                    urlConsulta: $urlConsulta,
                ))->afterCommit());
            }

            return $this->detalle($solicitud);
        });
    }

    public function eliminar(SolicitudPreseleccion $solicitud): void
    {
        DB::transaction(function () use ($solicitud) {
            $solicitud = SolicitudPreseleccion::query()->whereKey($solicitud->id)->lockForUpdate()->firstOrFail();

            if ($solicitud->estado === EstadoSolicitud::Aceptada) {
                $this->fallar('preseleccion.solicitud_aceptada_no_eliminable');
            }

            $solicitud->delete();
        });
    }

    private function etiquetaGrado(SolicitudPreseleccion $solicitud): string
    {
        $planNombre = $solicitud->grado?->planEstudio?->nombre;

        return $planNombre
            ? "{$solicitud->grado->nombre} · {$planNombre}"
            : (string) $solicitud->grado?->nombre;
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
