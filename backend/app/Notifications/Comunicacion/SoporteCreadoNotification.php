<?php

namespace App\Notifications\Comunicacion;

use App\Enums\Comunicacion\OrigenSoporte;
use App\Notifications\GedureNotification;

class SoporteCreadoNotification extends GedureNotification
{
    public function __construct(
        public readonly int $reporteId,
        public readonly string $codigo,
        public readonly string $origen,
        public readonly string $categoria,
        public readonly string $asunto,
    ) {}

    public function type(): string
    {
        return 'soporte_creado';
    }

    protected function title(object $notifiable): string
    {
        return $this->origen === OrigenSoporte::ContactoWeb->value
            ? __('notificaciones.soporte_creado.title_web')
            : __('notificaciones.soporte_creado.title_panel');
    }

    protected function body(object $notifiable): string
    {
        return __('notificaciones.soporte_creado.body', [
            'codigo' => $this->codigo,
            'asunto' => $this->asunto,
        ]);
    }

    protected function data(object $notifiable): array
    {
        return [
            'reporte_id' => $this->reporteId,
            'codigo' => $this->codigo,
            'origen' => $this->origen,
            'categoria' => $this->categoria,
        ];
    }

    protected function url(object $notifiable): ?string
    {
        return "/gedure/comunicacion/soporte?reporte={$this->reporteId}";
    }
}
