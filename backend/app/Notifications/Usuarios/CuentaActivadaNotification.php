<?php

namespace App\Notifications\Usuarios;

use App\Notifications\GedureNotification;

class CuentaActivadaNotification extends GedureNotification
{
    public function __construct(
        public readonly int $userId,
        public readonly string $nombre,
        public readonly string $username,
    ) {}

    public function type(): string
    {
        return 'cuenta_activada';
    }

    protected function title(object $notifiable): string
    {
        return __('notificaciones.cuenta_activada.title');
    }

    protected function body(object $notifiable): string
    {
        return __('notificaciones.cuenta_activada.body', [
            'nombre' => $this->nombre,
            'username' => $this->username,
        ]);
    }

    protected function data(object $notifiable): array
    {
        return [
            'user_id' => $this->userId,
            'nombre' => $this->nombre,
            'username' => $this->username,
        ];
    }

    protected function url(object $notifiable): ?string
    {
        return "/gedure/usuarios?id={$this->userId}";
    }
}
