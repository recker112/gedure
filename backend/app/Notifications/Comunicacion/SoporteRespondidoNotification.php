<?php

namespace App\Notifications\Comunicacion;

use App\Notifications\GedureNotification;

class SoporteRespondidoNotification extends GedureNotification
{
    public function __construct(
        public readonly int $reporteId,
        public readonly string $codigo,
        public readonly string $asunto,
        public readonly string $estado,
    ) {}

    public function type(): string
    {
        return 'soporte_respondido';
    }

    protected function title(object $notifiable): string
    {
        return __('notificaciones.soporte_respondido.title');
    }

    protected function body(object $notifiable): string
    {
        return __('notificaciones.soporte_respondido.body', [
            'codigo' => $this->codigo,
            'asunto' => $this->asunto,
        ]);
    }

    protected function data(object $notifiable): array
    {
        return [
            'reporte_id' => $this->reporteId,
            'codigo' => $this->codigo,
            'estado' => $this->estado,
        ];
    }

    protected function url(object $notifiable): ?string
    {
        return "/gedure/ayuda?reporte={$this->reporteId}";
    }
}
