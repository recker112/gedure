<?php

namespace App\Notifications\Finanzas;

use App\Notifications\GedureNotification;

class DeudaCreadaNotification extends GedureNotification
{
    public function __construct(
        public readonly int $cantidad,
        public readonly string $moneda,
        public readonly string $monto,
        public readonly ?string $descripcion = null,
        public readonly ?int $deudaId = null,
        public readonly ?int $loteId = null,
    ) {}

    public function type(): string
    {
        return 'deuda_creada';
    }

    protected function title(object $notifiable): string
    {
        return $this->cantidad === 1
            ? __('notificaciones.deuda_creada.title_una')
            : __('notificaciones.deuda_creada.title_varias');
    }

    protected function body(object $notifiable): string
    {
        if ($this->cantidad === 1) {
            return __('notificaciones.deuda_creada.body_una', [
                'descripcion' => $this->descripcion ?? 'Cargo escolar',
                'moneda' => $this->moneda,
                'monto' => $this->monto,
            ]);
        }

        return __('notificaciones.deuda_creada.body_varias', [
            'cantidad' => $this->cantidad,
            'moneda' => $this->moneda,
            'monto' => $this->monto,
        ]);
    }

    protected function data(object $notifiable): array
    {
        return array_filter([
            'cantidad' => $this->cantidad,
            'deuda_id' => $this->deudaId,
            'lote_id' => $this->loteId,
        ], fn ($valor) => $valor !== null);
    }

    protected function url(object $notifiable): ?string
    {
        return '/gedure/mis-finanzas';
    }
}
