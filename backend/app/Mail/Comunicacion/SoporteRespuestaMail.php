<?php

namespace App\Mail\Comunicacion;

use App\Enums\QueueName;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Queue\SerializesModels;

/**
 * Respuesta administrativa a un mensaje recibido desde el formulario público
 * de contacto (`/contactanos`). Solo datos escalares; se encola en `emails`.
 */
#[Queue(QueueName::Emails)]
class SoporteRespuestaMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $codigo,
        public string $nombreContacto,
        public string $asunto,
        public string $respuesta,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Re: {$this->asunto} ({$this->codigo})",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'mail.comunicacion.soporte-respuesta',
            text: 'mail.comunicacion.soporte-respuesta-text',
        );
    }
}
