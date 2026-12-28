<?php

namespace App\Services\Preseleccion;

use App\Enums\Academico\NivelEducativo;
use App\Enums\Permission;
use App\Enums\Preseleccion\EstadoConvocatoria;
use App\Enums\Preseleccion\EstadoSolicitud;
use App\Enums\Role;
use App\Enums\Usuarios\Nacionalidad;
use App\Mail\Preseleccion\SolicitudRecibidaMail;
use App\Models\Academico\Grado;
use App\Models\Preseleccion\Convocatoria;
use App\Models\Preseleccion\ConvocatoriaCupo;
use App\Models\Preseleccion\SolicitudPreseleccion;
use App\Models\User;
use App\Notifications\Preseleccion\SolicitudPreseleccionRecibidaNotification;
use App\Rules\Cedula;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

/**
 * Flujo público de preselección: convocatoria activa, postulación anónima
 * (con honeypot y anti-duplicado por cédula) y consulta por código + cédula
 * (docs/fases/fase-8-preseleccion.md §2.1–2.3, §5.1, §6.2–6.3).
 */
class PreseleccionPublicaService
{
    public function obtenerActiva(): ?Convocatoria
    {
        $convocatoria = Convocatoria::query()
            ->where('estado', EstadoConvocatoria::Abierta->value)
            ->with([
                'periodoEscolar:id,nombre,estado',
                'cupos' => fn ($q) => $q->where('activo', true)->with('grado.planEstudio'),
            ])
            ->first();

        if ($convocatoria === null) {
            return null;
        }

        $ordenados = $convocatoria->cupos
            ->sort(fn (ConvocatoriaCupo $a, ConvocatoriaCupo $b) => [
                $a->grado?->plan_estudio_id ?? 0,
                $a->grado?->orden ?? 0,
            ] <=> [
                $b->grado?->plan_estudio_id ?? 0,
                $b->grado?->orden ?? 0,
            ])
            ->values();

        $convocatoria->setRelation('cupos', $ordenados);

        return $convocatoria;
    }

    /** @param  array<string, mixed>  $datos */
    public function registrarSolicitud(array $datos): ?SolicitudPreseleccion
    {
        if (filled($datos['website'] ?? null)) {
            return null;
        }

        return DB::transaction(function () use ($datos) {
            $convocatoria = Convocatoria::query()
                ->where('estado', EstadoConvocatoria::Abierta->value)
                ->lockForUpdate()
                ->first();

            if ($convocatoria === null || ! $convocatoria->aceptaSolicitudesHoy()) {
                $this->fallar('preseleccion.convocatoria_no_abierta');
            }

            $gradoId = (int) $datos['grado_id'];
            $cupo = ConvocatoriaCupo::query()
                ->where('convocatoria_id', $convocatoria->id)
                ->where('grado_id', $gradoId)
                ->where('activo', true)
                ->first();

            if ($cupo === null) {
                $this->fallar('preseleccion.grado_no_habilitado');
            }

            $grado = Grado::query()->with('planEstudio')->findOrFail($gradoId);
            $aspiranteCedula = filled($datos['aspirante_cedula'] ?? null)
                ? (string) $datos['aspirante_cedula']
                : null;

            if ($grado->planEstudio->nivel === NivelEducativo::MediaTecnica && $aspiranteCedula === null) {
                throw ValidationException::withMessages([
                    'aspirante_cedula' => [__('preseleccion.aspirante_cedula_requerida_media')],
                ]);
            }

            if ($aspiranteCedula !== null) {
                $duplicada = SolicitudPreseleccion::query()
                    ->where('convocatoria_id', $convocatoria->id)
                    ->where('aspirante_cedula', $aspiranteCedula)
                    ->whereIn('estado', EstadoSolicitud::activas())
                    ->exists();

                if ($duplicada) {
                    $this->fallar('preseleccion.solicitud_duplicada_activa');
                }
            }

            $nacionalidad = (string) ($datos['aspirante_nacionalidad'] ?? Nacionalidad::Venezolana->value);
            $estadoNacimiento = $nacionalidad === Nacionalidad::Extranjera->value
                ? null
                : (filled($datos['aspirante_estado_nacimiento'] ?? null) ? trim((string) $datos['aspirante_estado_nacimiento']) : null);

            $solicitud = SolicitudPreseleccion::create([
                'codigo' => $this->generarCodigo(),
                'convocatoria_id' => $convocatoria->id,
                'grado_id' => $grado->id,
                'aspirante_nacionalidad' => $nacionalidad,
                'aspirante_cedula' => $aspiranteCedula,
                'aspirante_nombres' => trim((string) $datos['aspirante_nombres']),
                'aspirante_apellidos' => trim((string) $datos['aspirante_apellidos']),
                'aspirante_fecha_nacimiento' => $datos['aspirante_fecha_nacimiento'],
                'aspirante_sexo' => $datos['aspirante_sexo'],
                'aspirante_estado_nacimiento' => $estadoNacimiento,
                'aspirante_lugar_nacimiento' => filled($datos['aspirante_lugar_nacimiento'] ?? null) ? trim((string) $datos['aspirante_lugar_nacimiento']) : null,
                'aspirante_lateralidad' => $datos['aspirante_lateralidad'] ?? null,
                'aspirante_direccion' => $datos['aspirante_direccion'] ?? null,
                'aspirante_sector' => $datos['aspirante_sector'] ?? null,
                'aspirante_tipo_vivienda' => $datos['aspirante_tipo_vivienda'] ?? null,
                'aspirante_zona' => $datos['aspirante_zona'] ?? null,
                'aspirante_condicion_vivienda' => $datos['aspirante_condicion_vivienda'] ?? null,
                'plantel_procedencia' => filled($datos['plantel_procedencia'] ?? null) ? trim((string) $datos['plantel_procedencia']) : null,
                'ultimo_grado_cursado' => filled($datos['ultimo_grado_cursado'] ?? null) ? trim((string) $datos['ultimo_grado_cursado']) : null,
                'observaciones_postulante' => filled($datos['observaciones_postulante'] ?? null) ? trim((string) $datos['observaciones_postulante']) : null,
                'representante_cedula' => (string) $datos['representante_cedula'],
                'representante_nombre' => trim((string) $datos['representante_nombre']),
                'representante_email' => (string) $datos['representante_email'],
                'representante_telefono' => (string) $datos['representante_telefono'],
                'representante_sexo' => $datos['representante_sexo'] ?? null,
                'representante_direccion' => $datos['representante_direccion'] ?? null,
                'parentesco' => $datos['parentesco'],
                'estado' => EstadoSolicitud::Pendiente,
            ]);

            $solicitud->load(['grado.planEstudio', 'convocatoria']);

            $gradoEtiqueta = $this->etiquetaGrado($grado);
            $urlConsulta = rtrim((string) config('app.frontend_url'), '/').'/preseleccion/consultar';

            Mail::to($solicitud->representante_email)->queue((new SolicitudRecibidaMail(
                codigo: $solicitud->codigo,
                convocatoriaTitulo: $convocatoria->titulo,
                gradoNombre: $gradoEtiqueta,
                aspiranteNombre: $solicitud->nombreCompletoAspirante(),
                representanteNombre: $solicitud->representante_nombre,
                urlConsulta: $urlConsulta,
            ))->afterCommit());

            $this->notificarEquipo($solicitud, $gradoEtiqueta);

            return $solicitud;
        });
    }

    public function consultarEstado(string $codigo, string $representanteCedula): ?SolicitudPreseleccion
    {
        $codigoLimpio = strtoupper(trim($codigo));
        $cedulaLimpia = (string) Cedula::normalizar($representanteCedula);

        return SolicitudPreseleccion::query()
            ->where('codigo', $codigoLimpio)
            ->where('representante_cedula', $cedulaLimpia)
            ->with([
                'convocatoria:id,titulo,periodo_escolar_id',
                'convocatoria.periodoEscolar:id,nombre',
                'grado.planEstudio',
            ])
            ->first();
    }

    private function generarCodigo(): string
    {
        $anio = now(config('app.school_timezone'))->year;
        $prefijo = "PRE-{$anio}-";

        $ultimo = SolicitudPreseleccion::withTrashed()
            ->where('codigo', 'like', $prefijo.'%')
            ->orderByDesc('codigo')
            ->lockForUpdate()
            ->value('codigo');

        $consecutivo = 1;
        if (is_string($ultimo) && str_starts_with($ultimo, $prefijo)) {
            $consecutivo = ((int) substr($ultimo, strlen($prefijo))) + 1;
        }

        return sprintf('%s%04d', $prefijo, $consecutivo);
    }

    private function etiquetaGrado(Grado $grado): string
    {
        $planNombre = $grado->planEstudio?->nombre;

        return $planNombre ? "{$grado->nombre} · {$planNombre}" : $grado->nombre;
    }

    private function notificarEquipo(SolicitudPreseleccion $solicitud, string $gradoEtiqueta): void
    {
        $owners = User::role(Role::Owner)
            ->whereNull('suspended_at')
            ->whereNotNull('activated_at')
            ->get();

        $conPermiso = User::permission(Permission::PreseleccionSolicitudRevisar)
            ->whereNull('suspended_at')
            ->whereNotNull('activated_at')
            ->get();

        $destinatarios = $owners->merge($conPermiso)->unique('id');
        if ($destinatarios->isEmpty()) {
            return;
        }

        $notificacion = new SolicitudPreseleccionRecibidaNotification(
            solicitudId: (int) $solicitud->id,
            codigo: $solicitud->codigo,
            aspiranteNombre: $solicitud->nombreCompletoAspirante(),
            gradoNombre: $gradoEtiqueta,
        );

        foreach ($destinatarios as $destinatario) {
            $destinatario->notify($notificacion);
        }
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
