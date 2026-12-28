<?php

namespace App\Events\Comunicacion;

use App\Enums\QueueName;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\Attributes\Queue;

/**
 * Avance o finalización de un trabajo en cola (`importacion`, `boleta_lote`,
 * `documento_oficial`, `deuda_lote`, `conciliacion_bancaria`, `comunicado`).
 * Viaja por el canal personal de presencia del usuario que lo lanzó.
 */
#[Queue(QueueName::Events)]
class TrabajoActualizado implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets;

    public bool $afterCommit = true;

    /**
     * @param  array<string, mixed>  $resumen
     */
    public function __construct(
        public int $userId,
        public string $tipo,
        public int $trabajoId,
        public string $estado,
        public bool $enCurso,
        public array $resumen = [],
    ) {}

    public function broadcastOn(): array
    {
        return [new PresenceChannel('App.Models.User.'.$this->userId)];
    }

    public function broadcastAs(): string
    {
        return 'trabajo.actualizado';
    }

    /** @return array{tipo: string, id: int, estado: string, en_curso: bool, resumen: \stdClass} */
    public function broadcastWith(): array
    {
        return [
            'tipo' => $this->tipo,
            'id' => $this->trabajoId,
            'estado' => $this->estado,
            'en_curso' => $this->enCurso,
            'resumen' => (object) $this->resumen,
        ];
    }
}
