<?php

namespace App\Services\Auth;

use App\Events\Auth\SessionRevoked;
use App\Jobs\Auth\TerminateUserConnections;
use App\Models\User;

/**
 * Punto único para avisar de una revocación de tokens: emite `.session.revoked`
 * por el canal personal de presencia del usuario y encola el cierre de sus
 * WebSockets (`TerminateUserConnections`, con retraso). Ambos salen tras el
 * commit, así que se llama dentro de la transacción que revoca los tokens.
 *
 * No hace nada si no se revocó ningún token. No se invoca para el token
 * temporal del 2FA (ese cliente todavía no abre socket).
 *
 * `reason`: `suspended`, `offboarded`, `closed`, `email_changed`, `logout`,
 * `other`, `others`, `password_changed`, `password_reset`.
 */
class SessionRevocation
{
    /**
     * @param  iterable<int|string>  $tokenIds  ids de los tokens revocados
     * @param  bool  $all  si se revocaron todos los tokens del usuario
     */
    public static function revoked(User|int $user, iterable $tokenIds, bool $all, string $reason): void
    {
        $ids = array_values(array_map('intval', is_array($tokenIds) ? $tokenIds : iterator_to_array($tokenIds, false)));

        if ($ids === []) {
            return;
        }

        $userId = $user instanceof User ? (int) $user->getKey() : $user;

        SessionRevoked::dispatch($userId, $ids, $all, $reason);
        TerminateUserConnections::dispatch($userId);
    }
}
