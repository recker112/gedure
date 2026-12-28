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
 * Notificación de citación a entrevista de preselección.
 * Solo propiedades escalares; se encola en `emails`.
 */
#[Queue(QueueName::Emails)]
class SolicitudCitadaMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $codigo,
        public string $convocatoriaTitulo,
        public string $gradoNombre,
        public string $aspiranteNombre,
        public string $representanteNombre,
        public string $citaFechaFormateada,
        public string $citaLugar,
        public ?string $citaNotas,
        public ?string $mensajeRepresentante,
        public string $urlConsulta,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Cita de entrevista · Preselección {$this->codigo}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'mail.preseleccion.solicitud-citada',
            text: 'mail.preseleccion.solicitud-citada-text',
        );
    }
}
