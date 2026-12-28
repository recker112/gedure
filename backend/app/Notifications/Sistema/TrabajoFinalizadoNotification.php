<?php

namespace App\Notifications\Sistema;

use App\Notifications\GedureNotification;

class TrabajoFinalizadoNotification extends GedureNotification
{
    public function __construct(
        public readonly string $tipo,
        public readonly int $trabajoId,
        public readonly string $estado,
        public readonly string $mensaje,
        public readonly string $destino,
        public readonly bool $esError = false,
    ) {}

    public function type(): string
    {
        return 'trabajo_finalizado';
    }

    protected function title(object $notifiable): string
    {
        return $this->esError
            ? __('notificaciones.trabajo_finalizado.title_error')
            : __('notificaciones.trabajo_finalizado.title_ok');
    }

    protected function body(object $notifiable): string
    {
        return $this->mensaje;
    }

    protected function data(object $notifiable): array
    {
        return [
            'tipo' => $this->tipo,
            'trabajo_id' => $this->trabajoId,
            'estado' => $this->estado,
            'es_error' => $this->esError,
        ];
    }

    protected function url(object $notifiable): ?string
    {
        return $this->destino;
    }
}
