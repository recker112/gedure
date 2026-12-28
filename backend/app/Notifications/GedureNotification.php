<?php

namespace App\Notifications;

use App\Enums\QueueName;
use App\Models\User;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueueAfterCommit;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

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

    /** Indica si esta notificación se envía también por Web Push. */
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

        $channels = ['database', 'broadcast'];

        if (
            $this->webPush()
            && $notifiable instanceof User
            && filled(config('webpush.vapid.public_key'))
            && filled(config('webpush.vapid.private_key'))
        ) {
            $channels[] = WebPushChannel::class;
        }

        return $channels;
    }

    /**
     * @return array<string, string>
     */
    public function viaQueues(): array
    {
        return [
            'database' => QueueName::Events->value,
            'broadcast' => QueueName::Events->value,
            WebPushChannel::class => QueueName::Events->value,
        ];
    }

    /**
     * Payload mínimo para pantalla bloqueada: nunca incluye `data()` de dominio.
     */
    public function toWebPush(object $notifiable, Notification $notification): WebPushMessage
    {
        return (new WebPushMessage)
            ->title($this->title($notifiable))
            ->body($this->body($notifiable))
            ->icon('/icon-192.png')
            ->badge('/badge-96.png')
            ->tag($this->type())
            ->data([
                'id' => $this->id,
                'type' => $this->type(),
                'url' => $this->url($notifiable),
            ])
            ->options(['TTL' => 86400]);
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
