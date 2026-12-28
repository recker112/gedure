<?php

namespace App\Events\Auth;

use App\Enums\QueueName;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\Attributes\Queue;

/**
 * Se han revocado tokens de un usuario. Viaja por Reverb a su canal personal
 * de presencia (`presence-App.Models.User.{id}`, ver routes/channels.php) como
 * `.session.revoked` con `{all, token_ids, reason}`: cada cliente compara el id
 * de su token (la parte antes de `|` de `apiKey`) con `token_ids` para saber
 * si su sesión terminó.
 *
 * Solo escalares, sin `SerializesModels`: una cuenta dada de baja no se podría
 * restaurar en el worker (global scope de SoftDeletes). Se emite en cola y tras
 * el commit; no se despacha a mano, sino mediante `SessionRevocation::revoked()`,
 * que además encola el cierre de sus WebSockets.
 */
#[Queue(QueueName::Events)]
class SessionRevoked implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets;

    public bool $afterCommit = true;

    /**
     * @param  array<int|string>  $tokenIds
     */
    public function __construct(
        public int $userId,
        public array $tokenIds,
        public bool $all,
        public string $reason,
    ) {}

    public function broadcastOn(): array
    {
        return [new PresenceChannel('App.Models.User.'.$this->userId)];
    }

    public function broadcastAs(): string
    {
        return 'session.revoked';
    }

    /** @return array{all: bool, token_ids: list<int>, reason: string} */
    public function broadcastWith(): array
    {
        return [
            'all' => $this->all,
            'token_ids' => array_values(array_map('intval', $this->tokenIds)),
            'reason' => $this->reason,
        ];
    }
}
