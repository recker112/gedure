<?php

namespace App\Notifications\Finanzas;

use App\Notifications\GedureNotification;

class PagoVerificadoNotification extends GedureNotification
{
    public function __construct(
        public readonly int $pagoId,
        public readonly string $referencia,
        public readonly string $montoUsd,
    ) {}

    public function type(): string
    {
        return 'pago_verificado';
    }

    protected function title(object $notifiable): string
    {
        return __('notificaciones.pago_verificado.title');
    }

    protected function body(object $notifiable): string
    {
        return __('notificaciones.pago_verificado.body', [
            'referencia' => $this->referencia,
            'usd' => $this->montoUsd,
        ]);
    }

    protected function data(object $notifiable): array
    {
        return [
            'pago_id' => $this->pagoId,
            'referencia' => $this->referencia,
            'monto_usd' => $this->montoUsd,
        ];
    }

    protected function url(object $notifiable): ?string
    {
        return '/gedure/mis-finanzas?tab=pagos';
    }
}
