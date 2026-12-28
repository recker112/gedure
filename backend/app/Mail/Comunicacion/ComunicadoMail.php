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
 * Copia opcional por correo de un comunicado institucional.
 * Solo datos escalares; se encola en `emails`.
 */
#[Queue(QueueName::Emails)]
class ComunicadoMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $titulo,
        public string $prioridad,
        public string $resumen,
        public string $url,
    ) {}

    public function envelope(): Envelope
    {
        $prefijo = match ($this->prioridad) {
            'urgente' => '[Urgente] ',
            'importante' => '[Importante] ',
            default => '',
        };

        return new Envelope(
            subject: $prefijo.$this->titulo,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'mail.comunicacion.comunicado',
            text: 'mail.comunicacion.comunicado-text',
        );
    }
}
