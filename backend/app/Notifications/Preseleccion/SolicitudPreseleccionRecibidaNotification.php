<?php

namespace App\Notifications\Preseleccion;

use App\Notifications\GedureNotification;

class SolicitudPreseleccionRecibidaNotification extends GedureNotification
{
    public function __construct(
        public readonly int $solicitudId,
        public readonly string $codigo,
        public readonly string $aspiranteNombre,
        public readonly string $gradoNombre,
    ) {}

    public function type(): string
    {
        return 'preseleccion_recibida';
    }

    protected function title(object $notifiable): string
    {
        return __('notificaciones.preseleccion_recibida.title');
    }

    protected function body(object $notifiable): string
    {
        return __('notificaciones.preseleccion_recibida.body', [
            'codigo' => $this->codigo,
            'aspirante' => $this->aspiranteNombre,
            'grado' => $this->gradoNombre,
        ]);
    }

    protected function data(object $notifiable): array
    {
        return [
            'solicitud_id' => $this->solicitudId,
            'codigo' => $this->codigo,
            'aspirante_nombre' => $this->aspiranteNombre,
            'grado_nombre' => $this->gradoNombre,
        ];
    }

    protected function url(object $notifiable): ?string
    {
        return "/gedure/preseleccion?solicitud={$this->solicitudId}";
    }
}
