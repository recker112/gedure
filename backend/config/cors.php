<?php

use App\Support\AllowedOrigins;

/*
 * CORS (middleware global HandleCors).
 * - En local/testing se permite `*` para desarrollo en otro origen.
 * - En producción se restringe a `CORS_ALLOWED_ORIGINS` (separado por comas)
 *   o, si no está definido, al origen completo de `APP_URL`.
 * - `exposed_headers` expone `X-App-Version` para el aviso de nueva versión.
 */

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => AllowedOrigins::cors(env('APP_ENV'), env('CORS_ALLOWED_ORIGINS'), env('APP_URL')),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => ['X-App-Version'],

    'max_age' => 0,

    'supports_credentials' => false,

];
