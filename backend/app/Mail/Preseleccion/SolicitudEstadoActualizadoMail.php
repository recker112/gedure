<?php

namespace App\Mail\Preseleccion;

use App\Enums\QueueName;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Queue\SerializesModels;

/**
 * Notificación de cambio de estado de una solicitud de preselección.
 * Solo propiedades escalares; se encola en `emails`.
 */
#[Queue(QueueName::Emails)]
class SolicitudEstadoActualizadoMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $codigo,
        public string $convocatoriaTitulo,
        public string $gradoNombre,
        public string $aspiranteNombre,
        public string $representanteNombre,
        public string $estadoLabel,
        public ?string $mensajeRepresentante,
        public string $urlConsulta,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Actualización de preselección · {$this->codigo}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'mail.preseleccion.solicitud-estado-actualizado',
            text: 'mail.preseleccion.solicitud-estado-actualizado-text',
        );
    }
}
