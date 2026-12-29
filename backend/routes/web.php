<?php

use App\Http\Middleware\PreventSpaCache;
use Illuminate\Support\Facades\Route;

// La SPA de React (frontend/) se compila dentro de public/ y su index.html se
// instala como resources/views/app.blade.php. Cualquier ruta que no sea de la
// API la resuelve el router del cliente en el navegador.
//
// Excluidas: `api` (rutas de routes/api.php), `up` (healthcheck de Laravel),
// `app` (WebSockets de Reverb; Caddy lo atiende antes de llegar a PHP),
// `broadcasting` (auth de canales), `.well-known` (archivos estándar de
// descubrimiento), `assets/` (chunks de Vite) y los archivos raíz de PWA/Web
// Push e IA (`gedure-sw.js`, `site.webmanifest`, `llms.txt`): los existentes
// los sirve el servidor web; uno ausente debe dar 404 real y no el HTML de la
// SPA con 200.
Route::view('/{any?}', 'app')
    ->where('any', '^(?!(?:api|up|app|broadcasting|\.well-known)(?:/|$)|assets/|gedure-sw\.js$|site\.webmanifest$|llms\.txt$).*$')
    ->middleware(PreventSpaCache::class)
    ->name('spa');
