<?php

namespace App\Jobs\Finanzas;

use App\Enums\Finanzas\EstadoConciliacion;
use App\Enums\QueueName;
use App\Events\Comunicacion\TrabajoActualizado;
use App\Models\Finanzas\ConciliacionBancaria;
use App\Notifications\Sistema\TrabajoFinalizadoNotification;
use App\Services\Finanzas\ConciliacionBancariaService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\Queue;
use Throwable;

/**
 * Procesa la importación de movimientos bancarios y la conciliación
 * automática en la cola `default` (docs/fases/fase-6-pagos.md §4.3).
 */
#[Queue(QueueName::Default)]
class ProcesarConciliacionBancaria implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 300;

    public function __construct(public readonly int $conciliacionId) {}

    public function handle(ConciliacionBancariaService $service): void
    {
        $conciliacion = ConciliacionBancaria::query()
            ->with('cuentaBancaria')
            ->find($this->conciliacionId);

        if ($conciliacion === null || $conciliacion->estado !== EstadoConciliacion::Pendiente) {
            return;
        }

        $service->procesar($conciliacion);
    }

    public function failed(Throwable $exception): void
    {
        $conciliacion = ConciliacionBancaria::query()->with('subidoPor')->find($this->conciliacionId);
        if ($conciliacion === null) {
            return;
        }

        $conciliacion->forceFill([
            'estado' => EstadoConciliacion::Fallido,
            'error' => mb_substr($exception->getMessage(), 0, 1000),
            'completado_at' => now(),
        ])->save();

        if ($conciliacion->subido_por !== null) {
            TrabajoActualizado::dispatch(
                userId: (int) $conciliacion->subido_por,
                tipo: 'conciliacion_bancaria',
                trabajoId: (int) $conciliacion->id,
                estado: EstadoConciliacion::Fallido->value,
                enCurso: false,
            );
        }

        $actor = $conciliacion->subidoPor;
        if ($actor !== null && ! $actor->trashed() && ! $actor->isSuspended()) {
            $actor->notify(new TrabajoFinalizadoNotification(
                tipo: 'conciliacion_bancaria',
                trabajoId: (int) $conciliacion->id,
                estado: EstadoConciliacion::Fallido->value,
                mensaje: "La conciliación «{$conciliacion->archivo_nombre}» terminó con error.",
                destino: '/gedure/finanzas/pagos?tab=conciliacion',
                esError: true,
            ));
        }
    }
}
