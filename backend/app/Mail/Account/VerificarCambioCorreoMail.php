<?php

namespace App\Mail\Account;

use App\Enums\QueueName;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Queue\SerializesModels;

/**
 * Código de verificación enviado al **nuevo** correo cuando el usuario solicita
 * cambiar su dirección desde Mi cuenta → Seguridad. Cola `high` porque la
 * persona espera el código en pantalla.
 */
#[Queue(QueueName::High)]
class VerificarCambioCorreoMail extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * @param  string  $name  Nombre de la persona.
     * @param  string  $code  Código de verificación de 6 caracteres.
     * @param  string  $expireAt  Caducidad en formato legible (p. ej. "en 15 minutos").
     */
    public function __construct(
        public string $name,
        public string $code,
        public string $expireAt,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Confirma tu nuevo correo electrónico',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'mail.account.verificar-cambio-correo',
            text: 'mail.account.verificar-cambio-correo-text',
        );
    }
}
