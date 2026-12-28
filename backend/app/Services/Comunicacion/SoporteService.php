<?php

namespace App\Services\Comunicacion;

use App\Enums\Comunicacion\CategoriaSoporte;
use App\Enums\Comunicacion\EstadoSoporte;
use App\Enums\Comunicacion\OrigenSoporte;
use App\Enums\Permission;
use App\Enums\Role;
use App\Mail\Comunicacion\SoporteRespuestaMail;
use App\Models\Comunicacion\ReporteSoporte;
use App\Models\User;
use App\Notifications\Comunicacion\SoporteCreadoNotification;
use App\Notifications\Comunicacion\SoporteRespondidoNotification;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class SoporteService
{
    /** @param  array<string, mixed>  $datos */
    public function crearDesdeContactoWeb(array $datos): ?ReporteSoporte
    {
        if (filled($datos['website'] ?? null)) {
            return null;
        }

        return DB::transaction(function () use ($datos) {
            $reporte = ReporteSoporte::create([
                'codigo' => $this->generarCodigo(),
                'origen' => OrigenSoporte::ContactoWeb,
                'categoria' => CategoriaSoporte::Contacto,
                'asunto' => trim((string) $datos['asunto']),
                'mensaje' => trim((string) $datos['mensaje']),
                'nombre_contacto' => trim((string) $datos['nombre_contacto']),
                'email_contacto' => trim((string) $datos['email_contacto']),
                'telefono_contacto' => filled($datos['telefono_contacto'] ?? null)
                    ? trim((string) $datos['telefono_contacto'])
                    : null,
                'estado' => EstadoSoporte::Abierto,
            ]);

            $this->notificarEquipo($reporte);

            return $reporte;
        });
    }

    /** @param  array<string, mixed>  $datos */
    public function crearDesdePanel(array $datos, User $actor, ?string $userAgent): ReporteSoporte
    {
        return DB::transaction(function () use ($datos, $actor, $userAgent) {
            $reporte = ReporteSoporte::create([
                'codigo' => $this->generarCodigo(),
                'origen' => OrigenSoporte::Panel,
                'categoria' => CategoriaSoporte::from((string) $datos['categoria']),
                'asunto' => trim((string) $datos['asunto']),
                'mensaje' => trim((string) $datos['mensaje']),
                'ruta_origen' => filled($datos['ruta_origen'] ?? null)
                    ? Str::limit(trim((string) $datos['ruta_origen']), 255, '')
                    : null,
                'user_agent' => filled($userAgent)
                    ? Str::limit(trim((string) $userAgent), 255, '')
                    : null,
                'user_id' => $actor->id,
                'estado' => EstadoSoporte::Abierto,
            ]);

            $this->notificarEquipo($reporte, $actor);

            return $reporte->load(['user:id,name,username,email', 'atendidoPor:id,name,username']);
        });
    }

    public function listarPropios(User $user, int $perPage = 15): LengthAwarePaginator
    {
        return ReporteSoporte::query()
            ->where('origen', OrigenSoporte::Panel)
            ->where('user_id', $user->id)
            ->with('atendidoPor:id,name,username')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    /** @param  array<string, mixed>  $filtros */
    public function listarAdmin(array $filtros, int $perPage = 15): LengthAwarePaginator
    {
        $query = ReporteSoporte::query()
            ->with(['user:id,name,username,email', 'atendidoPor:id,name,username']);

        if (filled($filtros['origen'] ?? null)) {
            $query->where('origen', $filtros['origen']);
        }

        if (filled($filtros['categoria'] ?? null)) {
            $query->where('categoria', $filtros['categoria']);
        }

        if (filled($filtros['estado'] ?? null)) {
            $query->where('estado', $filtros['estado']);
        }

        if (filled($filtros['search'] ?? null)) {
            $like = '%'.addcslashes(trim((string) $filtros['search']), '\\%_').'%';
            $query->where(fn ($q) => $q
                ->where('codigo', 'like', $like)
                ->orWhere('asunto', 'like', $like)
                ->orWhere('nombre_contacto', 'like', $like)
                ->orWhere('email_contacto', 'like', $like)
                ->orWhereHas('user', fn ($u) => $u
                    ->where('name', 'like', $like)
                    ->orWhere('username', 'like', $like)
                    ->orWhere('email', 'like', $like)));
        }

        return $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    /** @param  array<string, mixed>  $datos */
    public function responder(ReporteSoporte $reporte, array $datos, User $actor): ReporteSoporte
    {
        return DB::transaction(function () use ($reporte, $datos, $actor) {
            $estado = EstadoSoporte::from((string) $datos['estado']);
            $cambios = ['estado' => $estado];

            $tieneRespuesta = array_key_exists('respuesta', $datos) && filled($datos['respuesta']);
            if ($tieneRespuesta) {
                $cambios['respuesta'] = trim((string) $datos['respuesta']);
                $cambios['atendido_por'] = $actor->id;
                $cambios['respondido_at'] = now();
            }

            $reporte->forceFill($cambios)->save();

            if ($tieneRespuesta) {
                if ($reporte->origen === OrigenSoporte::Panel) {
                    $autor = $reporte->user_id !== null
                        ? User::query()->find($reporte->user_id)
                        : null;

                    if ($autor !== null && ! $autor->trashed() && ! $autor->isSuspended()) {
                        $autor->notify(new SoporteRespondidoNotification(
                            reporteId: (int) $reporte->id,
                            codigo: $reporte->codigo,
                            asunto: $reporte->asunto,
                            estado: $reporte->estado->value,
                        ));
                    }
                } elseif (
                    $reporte->origen === OrigenSoporte::ContactoWeb
                    && (bool) ($datos['enviar_correo'] ?? false)
                    && filled($reporte->email_contacto)
                ) {
                    Mail::to($reporte->email_contacto)->queue((new SoporteRespuestaMail(
                        codigo: $reporte->codigo,
                        nombreContacto: (string) ($reporte->nombre_contacto ?: 'Estimado/a'),
                        asunto: $reporte->asunto,
                        respuesta: (string) $reporte->respuesta,
                    ))->afterCommit());
                }
            }

            return $reporte->fresh(['user:id,name,username,email', 'atendidoPor:id,name,username']);
        });
    }

    private function generarCodigo(): string
    {
        $anio = now()->year;
        $prefijo = "SOP-{$anio}-";

        $ultimo = ReporteSoporte::query()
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

    private function notificarEquipo(ReporteSoporte $reporte, ?User $excluir = null): void
    {
        $owners = User::role(Role::Owner)->whereNull('suspended_at')->whereNotNull('activated_at')->get();
        $conPermiso = User::permission(Permission::ComunicacionSoporteUpdate)->whereNull('suspended_at')->whereNotNull('activated_at')->get();

        $destinatarios = $owners
            ->merge($conPermiso)
            ->unique('id')
            ->when($excluir !== null, fn ($col) => $col->reject(fn (User $u) => (int) $u->id === (int) $excluir->id));

        if ($destinatarios->isEmpty()) {
            return;
        }

        $notificacion = new SoporteCreadoNotification(
            reporteId: (int) $reporte->id,
            codigo: $reporte->codigo,
            origen: $reporte->origen->value,
            categoria: $reporte->categoria->value,
            asunto: $reporte->asunto,
        );

        foreach ($destinatarios as $destinatario) {
            $destinatario->notify($notificacion);
        }
    }
}
