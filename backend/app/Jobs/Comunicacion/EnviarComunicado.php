<?php

namespace App\Jobs\Comunicacion;

use App\Enums\Comunicacion\EstadoComunicado;
use App\Enums\QueueName;
use App\Events\Comunicacion\TrabajoActualizado;
use App\Mail\Comunicacion\ComunicadoMail;
use App\Models\Comunicacion\Comunicado;
use App\Models\Comunicacion\ComunicadoLectura;
use App\Models\User;
use App\Notifications\Comunicacion\ComunicadoPublicadoNotification;
use App\Notifications\Sistema\TrabajoFinalizadoNotification;
use App\Services\Comunicacion\ComunicadoAudienciaService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

/**
 * Envía un comunicado en lotes de 200 destinatarios por la cola `events`,
 * registrando `comunicado_lecturas`, notificaciones in-app y (opcionalmente)
 * `ComunicadoMail` en la cola `emails`.
 */
#[Queue(QueueName::Events)]
class EnviarComunicado implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 300;

    public function __construct(
        public readonly int $comunicadoId,
        public readonly ?int $actorId = null,
    ) {}

    public function handle(ComunicadoAudienciaService $audiencias): void
    {
        $comunicado = Comunicado::query()->find($this->comunicadoId);
        if ($comunicado === null || $comunicado->estado !== EstadoComunicado::Enviando) {
            return;
        }

        $notificarA = $this->actorId ?? (int) $comunicado->creado_por;
        $enviados = 0;
        $totalEstimado = (int) $comunicado->total_destinatarios;
        $notificacion = new ComunicadoPublicadoNotification(
            comunicadoId: (int) $comunicado->id,
            titulo: $comunicado->titulo,
            prioridad: $comunicado->prioridad->value,
        );

        $urlCartelera = rtrim((string) config('app.frontend_url', config('app.url')), '/')
            ."/gedure/cartelera?comunicado={$comunicado->id}";
        $resumenCorreo = $this->extraerResumen($comunicado->cuerpo);

        $audiencias
            ->queryDestinatarios($comunicado->audiencia_tipo, $comunicado->audiencia_config)
            ->select(['users.id', 'users.email', 'users.name'])
            ->chunkById(200, function (Collection $usuarios) use ($comunicado, $notificacion, $notificarA, $urlCartelera, $resumenCorreo, &$enviados, $totalEstimado): void {
                $ahora = now();
                $filas = $usuarios->map(fn (User $user) => [
                    'comunicado_id' => $comunicado->id,
                    'user_id' => $user->id,
                    'created_at' => $ahora,
                ])->all();

                ComunicadoLectura::query()->insertOrIgnore($filas);

                $idsConCorreo = [];
                foreach ($usuarios as $user) {
                    $user->notify($notificacion);

                    if ($comunicado->enviar_correo && is_string($user->email) && filter_var($user->email, FILTER_VALIDATE_EMAIL)) {
                        Mail::to($user->email)->queue(new ComunicadoMail(
                            titulo: $comunicado->titulo,
                            prioridad: $comunicado->prioridad->value,
                            resumen: $resumenCorreo,
                            url: $urlCartelera,
                        ));
                        $idsConCorreo[] = (int) $user->id;
                    }
                }

                if ($idsConCorreo !== []) {
                    ComunicadoLectura::query()
                        ->where('comunicado_id', $comunicado->id)
                        ->whereIn('user_id', $idsConCorreo)
                        ->update(['correo_enviado_at' => $ahora]);
                }

                $enviados += $usuarios->count();

                $comunicado->forceFill(['enviados_count' => $enviados])->save();

                if ($notificarA > 0) {
                    TrabajoActualizado::dispatch(
                        userId: $notificarA,
                        tipo: 'comunicado',
                        trabajoId: (int) $comunicado->id,
                        estado: EstadoComunicado::Enviando->value,
                        enCurso: true,
                        resumen: [
                            'enviados' => $enviados,
                            'total' => max($totalEstimado, $enviados),
                        ],
                    );
                }
            }, 'users.id', 'id');

        $comunicado->forceFill([
            'estado' => EstadoComunicado::Publicado,
            'total_destinatarios' => $enviados,
            'enviados_count' => $enviados,
            'publicado_at' => $comunicado->publicado_at ?? now(),
        ])->save();

        if ($notificarA > 0) {
            TrabajoActualizado::dispatch(
                userId: $notificarA,
                tipo: 'comunicado',
                trabajoId: (int) $comunicado->id,
                estado: EstadoComunicado::Publicado->value,
                enCurso: false,
                resumen: [
                    'enviados' => $enviados,
                    'total' => $enviados,
                ],
            );

            $actor = User::query()->find($notificarA);
            if ($actor !== null && ! $actor->trashed() && ! $actor->isSuspended()) {
                $actor->notify(new TrabajoFinalizadoNotification(
                    tipo: 'comunicado',
                    trabajoId: (int) $comunicado->id,
                    estado: EstadoComunicado::Publicado->value,
                    mensaje: "El comunicado «{$comunicado->titulo}» se envió a {$enviados} destinatarios.",
                    destino: "/gedure/comunicacion?comunicado={$comunicado->id}",
                ));
            }
        }
    }

    public function failed(Throwable $exception): void
    {
        $comunicado = Comunicado::query()->find($this->comunicadoId);
        if ($comunicado === null) {
            return;
        }

        if ($comunicado->estado === EstadoComunicado::Enviando) {
            $comunicado->forceFill([
                'estado' => EstadoComunicado::Borrador,
                'publicado_at' => null,
            ])->save();
        }

        $notificarA = $this->actorId ?? (int) $comunicado->creado_por;
        if ($notificarA > 0) {
            TrabajoActualizado::dispatch(
                userId: $notificarA,
                tipo: 'comunicado',
                trabajoId: (int) $comunicado->id,
                estado: 'fallido',
                enCurso: false,
            );

            $actor = User::query()->find($notificarA);
            if ($actor !== null && ! $actor->trashed() && ! $actor->isSuspended()) {
                $actor->notify(new TrabajoFinalizadoNotification(
                    tipo: 'comunicado',
                    trabajoId: (int) $comunicado->id,
                    estado: 'fallido',
                    mensaje: "El envío del comunicado «{$comunicado->titulo}» terminó con error.",
                    destino: "/gedure/comunicacion?comunicado={$comunicado->id}",
                    esError: true,
                ));
            }
        }
    }

    private function extraerResumen(string $markdown): string
    {
        $plano = preg_replace('/\[([^\]]+)\]\(([^)]+)\)/', '$1', $markdown) ?? $markdown;
        $plano = preg_replace('/[#*_>`]+/', '', $plano) ?? $plano;
        $plano = trim(preg_replace('/\s+/', ' ', $plano) ?? $plano);

        return Str::limit($plano, 240);
    }
}
