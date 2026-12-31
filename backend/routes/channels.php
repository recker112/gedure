<?php

use App\Enums\Permission;
use Illuminate\Support\Facades\Broadcast;

// Autorización: POST /api/broadcasting/auth con `Authorization: Bearer <token>`
// definitivo (middleware `auth.full`, ver withBroadcasting en bootstrap/app.php).
// El token temporal del 2FA recibe 403 y sin token 401.
//
// Todos los canales son de **presencia** (`presence-*`) y no privados a
// propósito: Reverb 1.x solo guarda el `user_id` de una conexión que entra en
// un canal de presencia (desde el `channel_data` firmado), y
// `terminateUserConnections` solo cierra las conexiones con ese `user_id`.
// Laravel quita el prefijo (`private-`/`presence-`) antes de invocar el
// callback, así que se rechaza explícitamente la variante `private-`.

// Canal personal de presencia: `presence-App.Models.User.{id}`.
Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    if (! str_starts_with((string) request()->input('channel_name'), 'presence-')) {
        return false;
    }

    if ((int) $user->id !== (int) $id) {
        return false;
    }

    return ['id' => $user->id];
});

// Canal compartido de estado académico: `presence-academico.estado`.
Broadcast::channel('academico.estado', function ($user) {
    if (! str_starts_with((string) request()->input('channel_name'), 'presence-')) {
        return false;
    }

    if ($user->isSuspended()) {
        return false;
    }

    $autorizado = $user->canAny([
        Permission::NotasNotaShow->value,
        Permission::NotasNotaUpdate->value,
        Permission::AcademicoPeriodoShow->value,
        Permission::AcademicoLapsoAbrir->value,
        Permission::AcademicoLapsoCerrar->value,
    ]);

    if (! $autorizado) {
        return false;
    }

    return ['id' => $user->id];
});

// Canal compartido de estado de usuarios: `presence-usuarios.estado`.
Broadcast::channel('usuarios.estado', function ($user) {
    if (! str_starts_with((string) request()->input('channel_name'), 'presence-')) {
        return false;
    }

    if ($user->isSuspended()) {
        return false;
    }

    if (! $user->can(Permission::UsuariosUsuarioShow->value)) {
        return false;
    }

    return ['id' => $user->id];
});
