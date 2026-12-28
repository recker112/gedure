<?php

namespace App\Notifications\Finanzas;

use App\Notifications\GedureNotification;

class PagoReportadoNotification extends GedureNotification
{
    public function __construct(
        public readonly int $pagoId,
        public readonly string $representanteNombre,
        public readonly string $montoVes,
        public readonly string $referencia,
    ) {}

    public function type(): string
    {
        return 'pago_reportado';
    }

    protected function title(object $notifiable): string
    {
        return __('notificaciones.pago_reportado.title');
    }

    protected function body(object $notifiable): string
    {
        return __('notificaciones.pago_reportado.body', [
            'representante' => $this->representanteNombre,
            'monto' => $this->montoVes,
            'referencia' => $this->referencia,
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
        return "/gedure/finanzas/pagos?tab=pagos&pago={$this->pagoId}";
    }
}
