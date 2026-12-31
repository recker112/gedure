<?php

namespace App\Events\Usuarios;

use App\Enums\QueueName;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\Attributes\Queue;

/**
 * Aviso silencioso cuando una cuenta pendiente completa su activación.
 * Viaja por `presence-usuarios.estado` para refrescar el listado y ficha
 * de usuarios sin generar notificaciones persistentes ni toasts.
 */
#[Queue(QueueName::Events)]
class UsuarioActivado implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets;

    public bool $afterCommit = true;

    public function __construct(public int $userId) {}

    public function broadcastOn(): array
    {
        return [new PresenceChannel('usuarios.estado')];
    }

    public function broadcastAs(): string
    {
        return 'usuario.activado';
    }

    /** @return array{user_id: int} */
    public function broadcastWith(): array
    {
        return [
            'user_id' => $this->userId,
        ];
    }
}
