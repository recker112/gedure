<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Añade `X-App-Version: <config('app.version')>` a las respuestas de `api/*`
 * para que el frontend detecte que se desplegó otra versión y ofrezca
 * recargar. Si no hay versión (desarrollo sin `APP_VERSION`), no la añade.
 *
 * Se registra como middleware global (`bootstrap/app.php`) para cubrir también
 * errores (401, 403, 404, 422, 500) y rutas inexistentes. En desarrollo, donde
 * la SPA puede ser cross-origin, la cabecera está en `exposed_headers` de
 * `config/cors.php`.
 */
class AddAppVersionHeader
{
    public const HEADER = 'X-App-Version';

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $version = trim((string) config('app.version'));

        if ($version !== '' && $request->is('api/*')) {
            $response->headers->set(self::HEADER, $version);
        }

        return $response;
    }
}
