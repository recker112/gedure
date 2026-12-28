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
 * Confirmación de aceptación de una solicitud de preselección.
 * Solo propiedades escalares; se encola en `emails`.
 */
#[Queue(QueueName::Emails)]
class SolicitudAceptadaMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $codigo,
        public string $convocatoriaTitulo,
        public string $gradoNombre,
        public ?string $seccionNombre,
        public string $aspiranteNombre,
        public string $representanteNombre,
        public bool $cuentaNueva,
        public bool $activacionEnviada,
        public ?string $mensajeRepresentante,
        public string $urlAcceso,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Solicitud aceptada · Preselección {$this->codigo}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'mail.preseleccion.solicitud-aceptada',
            text: 'mail.preseleccion.solicitud-aceptada-text',
        );
    }
}
