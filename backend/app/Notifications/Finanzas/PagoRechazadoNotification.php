<?php

namespace App\Notifications\Finanzas;

use App\Notifications\GedureNotification;

class PagoRechazadoNotification extends GedureNotification
{
    public function __construct(
        public readonly int $pagoId,
        public readonly string $referencia,
        public readonly string $motivo,
    ) {}

    public function type(): string
    {
        return 'pago_rechazado';
    }

    protected function title(object $notifiable): string
    {
        return __('notificaciones.pago_rechazado.title');
    }

    protected function body(object $notifiable): string
    {
        return __('notificaciones.pago_rechazado.body', [
            'referencia' => $this->referencia,
            'motivo' => $this->motivo,
        ]);
    }

    protected function data(object $notifiable): array
    {
        return [
            'pago_id' => $this->pagoId,
            'referencia' => $this->referencia,
        ];
    }

    protected function url(object $notifiable): ?string
    {
        return '/gedure/mis-finanzas?tab=pagos';
    }
}
