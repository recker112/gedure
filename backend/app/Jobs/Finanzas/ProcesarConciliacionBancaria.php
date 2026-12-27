<?php

namespace App\Jobs\Finanzas;

use App\Enums\Finanzas\EstadoConciliacion;
use App\Enums\QueueName;
use App\Models\Finanzas\ConciliacionBancaria;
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
        $conciliacion = ConciliacionBancaria::query()->find($this->conciliacionId);
        if ($conciliacion === null) {
            return;
        }

        $conciliacion->forceFill([
            'estado' => EstadoConciliacion::Fallido,
            'error' => mb_substr($exception->getMessage(), 0, 1000),
            'completado_at' => now(),
        ])->save();
    }
}
