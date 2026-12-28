<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Evita que el navegador o un proxy intermedio cacheen el HTML de la SPA
 * (`app.blade.php`), para que al recargar tras un despliegue se obtengan las
 * referencias a los chunks más recientes.
 */
class PreventSpaCache
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        $response->headers->set('Cache-Control', 'no-store, no-cache, must-revalidate');

        return $response;
    }
}
