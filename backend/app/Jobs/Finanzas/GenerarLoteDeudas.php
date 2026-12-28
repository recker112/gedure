<?php

namespace App\Jobs\Finanzas;

use App\Enums\Finanzas\EstadoLoteFinanza;
use App\Enums\QueueName;
use App\Events\Comunicacion\TrabajoActualizado;
use App\Models\Finanzas\DeudaLote;
use App\Notifications\Sistema\TrabajoFinalizadoNotification;
use App\Services\Finanzas\LoteDeudaService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\Queue;
use Throwable;

/**
 * Procesa un lote masivo de deudas en la cola `default`
 * (docs/fases/fase-5-finanzas.md §4.2 y docs/backend/colas.md).
 */
#[Queue(QueueName::Default)]
class GenerarLoteDeudas implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 300;

    public function __construct(public readonly int $loteId) {}

    public function handle(LoteDeudaService $service): void
    {
        $lote = DeudaLote::query()->with('solicitadoPor')->find($this->loteId);
        if ($lote === null || $lote->estado !== EstadoLoteFinanza::Pendiente) {
            return;
        }

        $service->procesarLote($lote);
    }

    public function failed(Throwable $exception): void
    {
        $lote = DeudaLote::query()->with('solicitadoPor')->find($this->loteId);
        if ($lote === null) {
            return;
        }

        $lote->forceFill([
            'estado' => EstadoLoteFinanza::Fallido,
            'error' => $exception->getMessage(),
            'completado_at' => now(),
        ])->save();

        if ($lote->solicitado_por !== null) {
            TrabajoActualizado::dispatch(
                userId: (int) $lote->solicitado_por,
                tipo: 'deuda_lote',
                trabajoId: (int) $lote->id,
                estado: EstadoLoteFinanza::Fallido->value,
                enCurso: false,
            );
        }

        $actor = $lote->solicitadoPor;
        if ($actor !== null && ! $actor->trashed() && ! $actor->isSuspended()) {
            $actor->notify(new TrabajoFinalizadoNotification(
                tipo: 'deuda_lote',
                trabajoId: (int) $lote->id,
                estado: EstadoLoteFinanza::Fallido->value,
                mensaje: "El lote de deudas «{$lote->descripcion}» terminó con error.",
                destino: '/gedure/finanzas',
                esError: true,
            ));
        }
    }
}
