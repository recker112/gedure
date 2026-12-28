<?php

/*
 * CORS (middleware global HandleCors). Valores estándar de Laravel publicados
 * para exponer `X-App-Version` al navegador cuando la SPA llama a la API desde
 * otro origen (p. ej. desarrollo local). Sin `exposed_headers`, el navegador
 * oculta la cabecera y el aviso de nueva versión no puede leerla.
 */

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => ['*'],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => ['X-App-Version'],

    'max_age' => 0,

    'supports_credentials' => false,

];
