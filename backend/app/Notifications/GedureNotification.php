<?php

namespace App\Notifications;

use App\Enums\QueueName;
use App\Models\User;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueueAfterCommit;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

/**
 * Base de las notificaciones de Gedure (docs/backend/notificaciones.md).
 *
 * - Canales `database` (registro permanente, contador de no leídas) y
 *   `broadcast` (canal personal de presencia `presence-App.Models.User.{id}`
 *   para que Reverb registre el `user_id` del socket y pueda cerrarlo al
 *   revocar sesiones).
 * - En cola `events` tras el commit (`ShouldQueueAfterCommit`). Cada canal es
 *   su propio job (`viaQueues` + `BroadcastMessage::onQueue`).
 * - `type()` es un identificador estable en `snake_case` (no cambia una vez
 *   publicado). `title()` y `body()` van en texto plano.
 */
abstract class GedureNotification extends Notification implements ShouldQueueAfterCommit
{
    use Queueable;

    /** Id del destinatario del broadcast (fijado en `toBroadcast()`). */
    protected int|string|null $broadcastUserId = null;

    /** Identificador estable en `snake_case`. */
    abstract public function type(): string;

    /** Título en texto plano. */
    abstract protected function title(object $notifiable): string;

    /** Cuerpo en texto plano. */
    abstract protected function body(object $notifiable): string;

    /** Datos variables mínimos para renderizar enlaces o invalidar caché. */
    abstract protected function data(object $notifiable): array;

    /** Destino relativo en la SPA al hacer clic; `null` si no navega. */
    protected function url(object $notifiable): ?string
    {
        return null;
    }

    /** Reservado para Fase 9 (`WebPushChannel`). */
    protected function webPush(): bool
    {
        return true;
    }

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        if ($notifiable instanceof User && ! $notifiable->aceptaNotificacion($this->type())) {
            return [];
        }

        return ['database', 'broadcast'];
    }

    /**
     * @return array<string, string>
     */
    public function viaQueues(): array
    {
        return [
            'database' => QueueName::Events->value,
            'broadcast' => QueueName::Events->value,
        ];
    }

    public function databaseType(object $notifiable): string
    {
        return $this->type();
    }

    public function broadcastType(): string
    {
        return $this->type();
    }

    /**
     * @return array{title: string, body: string, data: array, url: ?string}
     */
    public function toArray(object $notifiable): array
    {
        return [
            'title' => $this->title($notifiable),
            'body' => $this->body($notifiable),
            'data' => $this->data($notifiable),
            'url' => $this->url($notifiable),
        ];
    }

    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        $this->broadcastUserId = $notifiable->getKey();
        $payload = $this->toArray($notifiable);

        return (new BroadcastMessage([
            ...$payload,
            'data' => (object) $payload['data'],
            'read_at' => null,
            'created_at' => now()->toIso8601String(),
        ]))->onQueue(QueueName::Events->value);
    }

    /**
     * @return list<PresenceChannel>
     */
    public function broadcastOn(): array
    {
        return [new PresenceChannel('App.Models.User.'.$this->broadcastUserId)];
    }
}
