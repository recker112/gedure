<?php

namespace App\Jobs\Auth;

use App\Enums\QueueName;
use GuzzleHttp\Exception\GuzzleException;
use Illuminate\Broadcasting\Broadcasters\PusherBroadcaster;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Log;
use Pusher\ApiErrorException;

/**
 * Cierra en Reverb todos los WebSockets de un usuario
 * (`POST /apps/{id}/users/{userId}/terminate_connections`). Reverb 1.x solo
 * conoce el usuario de una conexión que entró en un canal de presencia
 * (`presence-App.Models.User.{id}`). Al reconectar, las sesiones aún válidas
 * vuelven a autorizarse y las revocadas reciben 401 en `/api/broadcasting/auth`.
 *
 * Se despacha con `DELAY_SECONDS` de retraso (y tras el commit) para que antes
 * llegue `.session.revoked` por el socket.
 */
#[Queue(QueueName::Events)]
class TerminateUserConnections implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable;

    /** Retraso para que el evento `.session.revoked` llegue antes del cierre. */
    public const DELAY_SECONDS = 3;

    public int $tries = 3;

    public int $backoff = 5;

    public function __construct(public int $userId)
    {
        $this->delay(self::DELAY_SECONDS)->afterCommit();
    }

    public function handle(): void
    {
        $broadcaster = Broadcast::connection();

        if (! $broadcaster instanceof PusherBroadcaster) {
            return;
        }

        try {
            $broadcaster->getPusher()->terminateUserConnections((string) $this->userId);
        } catch (ApiErrorException|GuzzleException $e) {
            Log::warning('No se pudieron cerrar los WebSockets del usuario', [
                'user_id' => $this->userId,
                'attempt' => $this->attempts(),
                'error' => $e->getMessage(),
            ]);

            throw $e;
        }
    }
}
