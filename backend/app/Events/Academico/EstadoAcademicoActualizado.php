<?php

namespace App\Events\Academico;

use App\Enums\QueueName;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\Attributes\Queue;

/**
 * Cambio de estado de un periodo escolar o lapso (activación, cierre,
 * apertura/cierre de carga de notas). Viaja por `presence-academico.estado`.
 */
#[Queue(QueueName::Events)]
class EstadoAcademicoActualizado implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets;

    public bool $afterCommit = true;

    public function __construct(
        public int $periodoId,
        public ?int $lapsoId,
        public string $accion,
    ) {}

    public function broadcastOn(): array
    {
        return [new PresenceChannel('academico.estado')];
    }

    public function broadcastAs(): string
    {
        return 'academico.estado.actualizado';
    }

    /** @return array{periodo_id: int, lapso_id: ?int, accion: string} */
    public function broadcastWith(): array
    {
        return [
            'periodo_id' => $this->periodoId,
            'lapso_id' => $this->lapsoId,
            'accion' => $this->accion,
        ];
    }
}
