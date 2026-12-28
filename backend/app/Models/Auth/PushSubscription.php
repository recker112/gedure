<?php

namespace App\Models\Auth;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use NotificationChannels\WebPush\PushSubscription as BasePushSubscription;

/**
 * Suscripción Web Push de un navegador, ligada al token Sanctum de la sesión
 * que la creó (`cascadeOnDelete`). `User::routeNotificationForWebPush()` solo
 * entrega a filas con token activo y endpoint permitido por `PushEndpoint`.
 *
 * @property int|null $personal_access_token_id
 */
#[Fillable(['endpoint', 'public_key', 'auth_token', 'content_encoding', 'personal_access_token_id'])]
class PushSubscription extends BasePushSubscription
{
    /** Tope de suscripciones por usuario; al exceder se podan las más antiguas. */
    public const MAX_PER_USER = 10;

    /**
     * @return BelongsTo<PersonalAccessToken, $this>
     */
    public function token(): BelongsTo
    {
        return $this->belongsTo(PersonalAccessToken::class, 'personal_access_token_id');
    }
}
