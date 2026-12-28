<?php

namespace App\Notifications\Documentos;

use App\Notifications\GedureNotification;

class BoletaPublicadaNotification extends GedureNotification
{
    public function __construct(
        public readonly int $boletaId,
        public readonly int $estudianteId,
        public readonly string $estudianteNombre,
        public readonly string $periodoNombre,
        public readonly int $lapsoHasta,
    ) {}

    public function type(): string
    {
        return 'boleta_publicada';
    }

    protected function title(object $notifiable): string
    {
        return __('notificaciones.boleta_publicada.title');
    }

    protected function body(object $notifiable): string
    {
        $corte = $this->lapsoHasta === 3 ? 'final' : "{$this->lapsoHasta}.º lapso";

        return __('notificaciones.boleta_publicada.body', [
            'estudiante' => $this->estudianteNombre,
            'periodo' => $this->periodoNombre,
            'corte' => $corte,
        ]);
    }

    protected function data(object $notifiable): array
    {
        return [
            'boleta_id' => $this->boletaId,
            'estudiante_id' => $this->estudianteId,
            'lapso_hasta' => $this->lapsoHasta,
        ];
    }

    protected function url(object $notifiable): ?string
    {
        return "/gedure/mis-estudiantes/{$this->estudianteId}?tab=boletas";
    }
}
