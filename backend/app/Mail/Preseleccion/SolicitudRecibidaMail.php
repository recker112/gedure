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
 * Confirmación de recepción de una solicitud de preselección pública.
 * Solo propiedades escalares; se encola en `emails`.
 */
#[Queue(QueueName::Emails)]
class SolicitudRecibidaMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $codigo,
        public string $convocatoriaTitulo,
        public string $gradoNombre,
        public string $aspiranteNombre,
        public string $representanteNombre,
        public string $urlConsulta,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Solicitud de preselección recibida · {$this->codigo}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'mail.preseleccion.solicitud-recibida',
            text: 'mail.preseleccion.solicitud-recibida-text',
        );
    }
}
