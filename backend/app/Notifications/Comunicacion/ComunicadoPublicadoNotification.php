<?php

namespace App\Notifications\Comunicacion;

use App\Notifications\GedureNotification;

class ComunicadoPublicadoNotification extends GedureNotification
{
    public function __construct(
        public readonly int $comunicadoId,
        public readonly string $titulo,
        public readonly string $prioridad,
    ) {}

    public function type(): string
    {
        return 'comunicado_publicado';
    }

    protected function title(object $notifiable): string
    {
        return __('notificaciones.comunicado_publicado.title');
    }

    protected function body(object $notifiable): string
    {
        return __('notificaciones.comunicado_publicado.body', [
            'titulo' => $this->titulo,
        ]);
    }

    protected function data(object $notifiable): array
    {
        return [
            'comunicado_id' => $this->comunicadoId,
            'prioridad' => $this->prioridad,
        ];
    }

    protected function url(object $notifiable): ?string
    {
        return "/gedure/cartelera?comunicado={$this->comunicadoId}";
    }
}
