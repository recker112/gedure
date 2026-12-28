<?php

use App\Models\Auth\PushSubscription;

return [

    /*
    |--------------------------------------------------------------------------
    | Claves VAPID
    |--------------------------------------------------------------------------
    | Se generan una vez por entorno con `php artisan webpush:vapid`.
    | Si falta `public_key` o `private_key`, Web Push queda deshabilitado de
    | forma limpia (`webpush_server: null`, sin encolar `WebPushChannel`).
    */
    'vapid' => [
        'subject' => env('VAPID_SUBJECT'),
        'public_key' => env('VAPID_PUBLIC_KEY'),
        'private_key' => env('VAPID_PRIVATE_KEY'),
        'pem_file' => env('VAPID_PEM_FILE'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Modelo y tabla
    |--------------------------------------------------------------------------
    | Modelo propio ligado a `personal_access_tokens.id` (`cascadeOnDelete`).
    | `database_connection` queda en null para heredar siempre la conexión
    | activa (MariaDB en dev/prod, SQLite en memoria en Pest).
    */
    'model' => PushSubscription::class,

    'table_name' => env('WEBPUSH_DB_TABLE', 'push_subscriptions'),

    'database_connection' => env('WEBPUSH_DB_CONNECTION'),

    /*
    |--------------------------------------------------------------------------
    | Cliente HTTP de entrega (Guzzle)
    |--------------------------------------------------------------------------
    | Plazos cortos para no bloquear la cola `events` y sin redirecciones
    | (evita que un 3xx salte `allowed_hosts`). Aplicado en
    | `App\Providers\WebPushServiceProvider` porque `PendingRequest::buildClient()`
    | en Laravel >= 13.13 descarta estas opciones.
    */
    'client_options' => [
        'timeout' => 5,
        'connect_timeout' => 3,
        'allow_redirects' => false,
    ],

    /*
    |--------------------------------------------------------------------------
    | Lista blanca de hosts push (anti-SSRF)
    |--------------------------------------------------------------------------
    | `*.` admite solo subdominios estrictos (nunca el dominio desnudo ni un
    | sufijo engañoso como `evilpush.apple.com`).
    */
    'allowed_hosts' => [
        'fcm.googleapis.com',                   // Chrome, Android, Opera, Samsung Internet y otros Chromium
        'updates.push.services.mozilla.com',    // Firefox
        '*.push.services.mozilla.com',
        '*.notify.windows.com',                 // Edge (WNS)
        'web.push.apple.com',                   // Safari (macOS, iOS)
        '*.push.apple.com',
    ],

    'automatic_padding' => env('WEBPUSH_AUTOMATIC_PADDING', true),

];
