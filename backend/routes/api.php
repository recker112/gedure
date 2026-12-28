<?php

use Illuminate\Support\Facades\Route;

/**
 * API GEDURE
 *
 * El frontend consume `/api/v1`. Aquí se versionan las rutas de la API.
 *
 * La autorización de canales de broadcasting NO está aquí: la registra
 * `withBroadcasting` (bootstrap/app.php) en POST /api/broadcasting/auth.
 */
Route::prefix('v1')->group(function () {
    /**
     * Auth API (login, 2FA, sesión, códigos de seguridad y activación de cuentas). Define su propio
     * middleware ruta a ruta porque mezcla rutas públicas, rutas del token
     * temporal del 2FA y rutas de acceso completo.
     */
    Route::prefix('auth')->group(function () {
        require __DIR__.'/api/auth/auth.api.php';
        require __DIR__.'/api/auth/security_code.api.php';
        require __DIR__.'/api/auth/activacion.api.php';
    });

    /**
     * Rutas públicas institucionales (noticias públicas y contacto web).
     */
    Route::prefix('publico')->group(function () {
        require __DIR__.'/api/publico.api.php';
    });

    /**
     * Rutas privadas: exigen un token que ya haya superado el 2FA (`auth.full`,
     * bootstrap/app.php). Cualquier ruta nueva que requiera sesión va aquí.
     */
    Route::middleware('auth.full')->group(function () {
        /**
         * Usuarios: personas, bitácora, catálogo de acceso y roles/permisos. Sin prefijo de
         * módulo en la URL (`/usuarios`, `/roles`, `/permisos`), ver
         * docs/fases/fase-1-usuarios.md §4.
         */
        require __DIR__.'/api/usuarios/usuarios.api.php';
        require __DIR__.'/api/usuarios/catalogo.api.php';
        require __DIR__.'/api/usuarios/acceso.api.php';
        require __DIR__.'/api/usuarios/estudiantes.api.php';
        require __DIR__.'/api/usuarios/importaciones.api.php';

        /** Módulo `mis-estudiantes`: vista de solo lectura del representante. */
        require __DIR__.'/api/mis-estudiantes/mis-estudiantes.api.php';

        /** Módulo `academico`: estructura académica del plantel (prefijo `/academico`). */
        Route::prefix('academico')->group(function () {
            require __DIR__.'/api/academico/periodos.api.php';
            require __DIR__.'/api/academico/lapsos.api.php';
            require __DIR__.'/api/academico/planes.api.php';
            require __DIR__.'/api/academico/materias.api.php';
            require __DIR__.'/api/academico/secciones.api.php';
            require __DIR__.'/api/academico/inscripciones.api.php';
        });

        /** Módulo `notas`: carga de notas, cuaderno opcional, cierre y sábana (prefijo `/notas`). */
        Route::prefix('notas')->group(function () {
            require __DIR__.'/api/notas/notas.api.php';
            require __DIR__.'/api/notas/cuaderno.api.php';
            require __DIR__.'/api/notas/cierre.api.php';
            require __DIR__.'/api/notas/sabana.api.php';
        });

        /** Módulo `documentos`: plantel, boletas PDF, plantillas Word y documentos oficiales (prefijo `/documentos`). */
        Route::prefix('documentos')->group(function () {
            require __DIR__.'/api/documentos/plantel.api.php';
            require __DIR__.'/api/documentos/boletas.api.php';
            require __DIR__.'/api/documentos/plantillas.api.php';
            require __DIR__.'/api/documentos/oficiales.api.php';
        });

        /** Módulo `finanzas`: configuración, tasa BCV, conceptos, cuentas bancarias, deudas, lotes, monederos y morosidad (prefijo `/finanzas`). */
        Route::prefix('finanzas')->group(function () {
            require __DIR__.'/api/finanzas/configuracion.api.php';
            require __DIR__.'/api/finanzas/tasas.api.php';
            require __DIR__.'/api/finanzas/conceptos.api.php';
            require __DIR__.'/api/finanzas/cuentas_bancarias.api.php';
            require __DIR__.'/api/finanzas/conciliaciones.api.php';
            require __DIR__.'/api/finanzas/pagos.api.php';
            require __DIR__.'/api/finanzas/monederos.api.php';
            require __DIR__.'/api/finanzas/deudas.api.php';
            require __DIR__.'/api/finanzas/lotes.api.php';
            require __DIR__.'/api/finanzas/morosidad.api.php';
        });

        /** Módulo `mis-finanzas`: autoservicio financiero del representante (prefijo `/mis-finanzas`). */
        Route::prefix('mis-finanzas')->group(function () {
            require __DIR__.'/api/mis-finanzas/mis-finanzas.api.php';
        });

        /** Notificaciones personales persistentes y en tiempo real (prefijo `/notificaciones`). */
        Route::prefix('notificaciones')->group(function () {
            require __DIR__.'/api/notificaciones.api.php';
        });

        /** Web Push (prefijo `/webpush`). */
        Route::prefix('webpush')->group(function () {
            require __DIR__.'/api/webpush.api.php';
        });

        /** Módulo `comunicacion`: cartelera, noticias, comunicados y soporte (prefijo `/comunicacion`). */
        Route::prefix('comunicacion')->group(function () {
            require __DIR__.'/api/comunicacion/noticias.api.php';
            require __DIR__.'/api/comunicacion/comunicados.api.php';
            require __DIR__.'/api/comunicacion/soporte.api.php';
        });

        /** Módulo `preseleccion`: convocatorias y solicitudes de nuevos ingresos (prefijo `/preseleccion`). */
        Route::prefix('preseleccion')->group(function () {
            require __DIR__.'/api/preseleccion/convocatorias.api.php';
            require __DIR__.'/api/preseleccion/solicitudes.api.php';
        });

        /** Ayuda interna: reportes de soporte del usuario autenticado (prefijo `/ayuda`). */
        Route::prefix('ayuda')->group(function () {
            require __DIR__.'/api/ayuda.api.php';
        });

        /** Mi cuenta: perfil, contraseña, sesiones activas y guías vistas (prefijo `/cuenta`). */
        Route::prefix('cuenta')->group(function () {
            require __DIR__.'/api/cuenta.api.php';
        });
    });
});
