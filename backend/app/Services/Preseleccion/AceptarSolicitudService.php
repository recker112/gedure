<?php

namespace App\Services\Preseleccion;

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Preseleccion\EstadoSolicitud;
use App\Enums\Role;
use App\Enums\Usuarios\TipoActividad;
use App\Mail\Preseleccion\SolicitudAceptadaMail;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Seccion;
use App\Models\Preseleccion\ConvocatoriaCupo;
use App\Models\Preseleccion\SolicitudPreseleccion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Services\Academico\InscripcionService;
use App\Services\Usuarios\ActivacionService;
use App\Services\Usuarios\Bitacora;
use App\Services\Usuarios\EstudianteService;
use App\Support\PermissionEvents;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Aceptación atómica de una solicitud de preselección:
 * valida cédula y cupo, reutiliza o crea la cuenta de representante (sin pasar
 * por GrantGuard para permitir delegar `preseleccion.solicitud.aceptar`),
 * crea el estudiante vinculado como principal, inscribe opcionalmente en una
 * sección activa y encola `SolicitudAceptadaMail` (docs/fases/fase-8-preseleccion.md §6.1).
 */
class AceptarSolicitudService
{
    public function __construct(
        private readonly EstudianteService $estudiantes,
        private readonly InscripcionService $inscripciones,
        private readonly ActivacionService $activaciones,
        private readonly Bitacora $bitacora,
        private readonly SolicitudAdminService $solicitudesAdmin,
    ) {}

    /** @param  array<string, mixed>  $datos */
    public function aceptar(SolicitudPreseleccion $solicitud, array $datos, User $actor): SolicitudPreseleccion
    {
        return DB::transaction(function () use ($solicitud, $datos, $actor) {
            $solicitud = SolicitudPreseleccion::query()
                ->with(['convocatoria.periodoEscolar', 'grado.planEstudio'])
                ->whereKey($solicitud->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($solicitud->estado->esTerminal()) {
                $this->fallar('preseleccion.solicitud_terminal_no_transicionable');
            }

            $cedulaAspirante = filled($datos['aspirante_cedula'] ?? null)
                ? (string) $datos['aspirante_cedula']
                : $solicitud->aspirante_cedula;

            if ($cedulaAspirante === null || $cedulaAspirante === '') {
                throw ValidationException::withMessages([
                    'aspirante_cedula' => [__('preseleccion.solicitud_aspirante_cedula_requerida')],
                ]);
            }

            if (Estudiante::query()->where('cedula', $cedulaAspirante)->exists()) {
                $this->fallar('preseleccion.solicitud_aspirante_duplicado');
            }

            $cupo = ConvocatoriaCupo::query()
                ->where('convocatoria_id', $solicitud->convocatoria_id)
                ->where('grado_id', $solicitud->grado_id)
                ->lockForUpdate()
                ->first();

            $observacionesInternas = array_key_exists('observaciones_internas', $datos)
                ? (filled($datos['observaciones_internas']) ? trim((string) $datos['observaciones_internas']) : null)
                : $solicitud->observaciones_internas;

            if ($cupo !== null && $cupo->cupos !== null) {
                $aceptadas = SolicitudPreseleccion::query()
                    ->where('convocatoria_id', $solicitud->convocatoria_id)
                    ->where('grado_id', $solicitud->grado_id)
                    ->where('estado', EstadoSolicitud::Aceptada->value)
                    ->count();

                if ($aceptadas >= $cupo->cupos) {
                    if (! (bool) ($datos['forzar_cupo'] ?? false)) {
                        $this->fallar('preseleccion.solicitud_cupo_lleno');
                    }

                    $nota = __('preseleccion.nota_cupo_forzado', ['actor' => $actor->name]);
                    $observacionesInternas = $observacionesInternas
                        ? $observacionesInternas."\n".$nota
                        : $nota;
                }
            }

            $enviarActivacion = (bool) ($datos['enviar_activacion'] ?? true);
            [$representante, $cuentaNueva, $activacionEnviada] = $this->resolverRepresentante(
                $solicitud,
                $actor,
                $enviarActivacion,
            );

            $estudiante = $this->estudiantes->crear([
                'cedula' => $cedulaAspirante,
                'nacionalidad' => $solicitud->aspirante_nacionalidad->value,
                'nombres' => $solicitud->aspirante_nombres,
                'apellidos' => $solicitud->aspirante_apellidos,
                'fecha_nacimiento' => $solicitud->aspirante_fecha_nacimiento->format('Y-m-d'),
                'sexo' => $solicitud->aspirante_sexo->value,
                'estado_nacimiento' => $solicitud->aspirante_estado_nacimiento,
                'lugar_nacimiento' => $solicitud->aspirante_lugar_nacimiento,
                'lateralidad' => $solicitud->aspirante_lateralidad?->value,
                'direccion' => $solicitud->aspirante_direccion,
                'sector' => $solicitud->aspirante_sector?->value,
                'tipo_vivienda' => $solicitud->aspirante_tipo_vivienda?->value,
                'zona' => $solicitud->aspirante_zona?->value,
                'condicion_vivienda' => $solicitud->aspirante_condicion_vivienda?->value,
                'representantes' => [[
                    'user_id' => $representante->id,
                    'parentesco' => $solicitud->parentesco->value,
                    'principal' => true,
                ]],
            ], $actor);

            $inscripcion = null;
            $seccionNombre = null;

            if (filled($datos['seccion_id'] ?? null)) {
                [$inscripcion, $seccionNombre] = $this->inscribirEnSeccion(
                    $solicitud,
                    $estudiante,
                    (int) $datos['seccion_id'],
                    $actor,
                );
            }

            $mensajeRepresentante = array_key_exists('mensaje_representante', $datos)
                ? (filled($datos['mensaje_representante']) ? trim((string) $datos['mensaje_representante']) : null)
                : $solicitud->mensaje_representante;

            $solicitud->forceFill([
                'aspirante_cedula' => $cedulaAspirante,
                'estado' => EstadoSolicitud::Aceptada,
                'mensaje_representante' => $mensajeRepresentante,
                'observaciones_internas' => $observacionesInternas,
                'revisado_por' => $actor->id,
                'resuelta_at' => now(),
                'representante_user_id' => $representante->id,
                'estudiante_id' => $estudiante->id,
                'inscripcion_id' => $inscripcion?->id,
            ])->save();

            $planNombre = $solicitud->grado?->planEstudio?->nombre;
            $gradoEtiqueta = $planNombre
                ? "{$solicitud->grado->nombre} · {$planNombre}"
                : (string) $solicitud->grado?->nombre;

            Mail::to($representante->email)->queue((new SolicitudAceptadaMail(
                codigo: $solicitud->codigo,
                convocatoriaTitulo: $solicitud->convocatoria->titulo,
                gradoNombre: $gradoEtiqueta,
                seccionNombre: $seccionNombre,
                aspiranteNombre: $solicitud->nombreCompletoAspirante(),
                representanteNombre: $representante->name,
                cuentaNueva: $cuentaNueva,
                activacionEnviada: $activacionEnviada,
                mensajeRepresentante: $mensajeRepresentante,
                urlAcceso: rtrim((string) config('app.frontend_url'), '/').'/auth',
            ))->afterCommit());

            return $this->solicitudesAdmin->detalle($solicitud);
        });
    }

    /**
     * @return array{0: User, 1: bool, 2: bool}
     */
    private function resolverRepresentante(
        SolicitudPreseleccion $solicitud,
        User $actor,
        bool $enviarActivacion,
    ): array {
        $existente = User::withTrashed()
            ->where('username', $solicitud->representante_cedula)
            ->lockForUpdate()
            ->first();

        if ($existente !== null) {
            if ($existente->trashed() || $existente->isSuspended()) {
                $this->fallar('preseleccion.solicitud_representante_inactivo');
            }

            if (! $existente->hasRole(Role::Representante)) {
                PermissionEvents::withoutEvents(fn () => $existente->assignRole(Role::Representante));
                $this->bitacora->registrar($existente, TipoActividad::RolCambiado, $actor, [
                    'rol' => Role::Representante->value,
                    'cambio' => 'agregado',
                ]);
                $userId = (int) $existente->id;
                DB::afterCommit(fn () => PermissionEvents::notifyUsers([$userId]));
            }

            return [$existente, false, false];
        }

        if (User::withTrashed()->where('email', $solicitud->representante_email)->exists()) {
            $this->fallar('preseleccion.solicitud_correo_otra_cuenta');
        }

        $user = new User([
            'name' => $solicitud->representante_nombre,
            'username' => $solicitud->representante_cedula,
            'email' => $solicitud->representante_email,
            'telefono' => $solicitud->representante_telefono,
            'direccion' => $solicitud->representante_direccion,
            'sexo' => $solicitud->representante_sexo?->value,
        ]);
        $user->forceFill([
            'password' => Str::password(40),
            'activated_at' => null,
        ])->save();

        PermissionEvents::withoutEvents(fn () => $user->assignRole(Role::Representante));
        $this->bitacora->registrar($user, TipoActividad::CuentaCreada, $actor);

        $activacionEnviada = false;
        if ($enviarActivacion) {
            $this->activaciones->emitir($user, $actor);
            $activacionEnviada = true;
        }

        return [$user, true, $activacionEnviada];
    }

    /**
     * @return array{0: Inscripcion, 1: string}
     */
    private function inscribirEnSeccion(
        SolicitudPreseleccion $solicitud,
        Estudiante $estudiante,
        int $seccionId,
        User $actor,
    ): array {
        if ($solicitud->convocatoria->periodoEscolar->estado === EstadoPeriodo::Cerrado) {
            $this->fallar('preseleccion.solicitud_periodo_cerrado');
        }

        $seccion = Seccion::query()->whereKey($seccionId)->lockForUpdate()->first();
        if (
            $seccion === null
            || (int) $seccion->periodo_escolar_id !== (int) $solicitud->convocatoria->periodo_escolar_id
            || (int) $seccion->grado_id !== (int) $solicitud->grado_id
        ) {
            $this->fallar('preseleccion.solicitud_seccion_invalida');
        }

        if (! $seccion->activa) {
            $this->fallar('preseleccion.solicitud_seccion_inactiva');
        }

        $resultado = $this->inscripciones->inscribirEnBloque($seccion, [$estudiante->id], null, $actor);
        if ($resultado['created']->isEmpty()) {
            $msg = $resultado['failed'][0]['msg'] ?? __('preseleccion.solicitud_seccion_invalida');
            throw new HttpResponseException(response()->json([
                'status' => 422,
                'msg' => $msg,
            ], 422));
        }

        /** @var Inscripcion $inscripcion */
        $inscripcion = $resultado['created']->first();
        $etiqueta = $seccion->codigo ? "{$seccion->letra} ({$seccion->codigo})" : $seccion->letra;

        return [$inscripcion, $etiqueta];
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
