<?php

use App\Http\Controllers\Comunicacion\ContactoPublicoController;
use App\Http\Controllers\Comunicacion\NoticiaPublicaController;
use App\Http\Controllers\Preseleccion\PreseleccionPublicaController;
use Illuminate\Support\Facades\Route;

// Rutas públicas (sin autenticación): solo noticias con visibilidad pública y publicadas.
Route::get('/noticias', [NoticiaPublicaController::class, 'index'])->name('publico.noticias.index');
Route::get('/noticias/{slug}', [NoticiaPublicaController::class, 'show'])->name('publico.noticias.show');
Route::get('/noticias/{slug}/portada', [NoticiaPublicaController::class, 'portada'])->name('publico.noticias.portada');
Route::get('/noticias/{slug}/imagenes/{imagen}', [NoticiaPublicaController::class, 'imagen'])
    ->whereNumber('imagen')
    ->name('publico.noticias.imagen');

// Formulario público de contacto con rate limit y honeypot (`website`).
Route::post('/contacto', [ContactoPublicoController::class, 'store'])
    ->middleware('throttle:contacto')
    ->name('publico.contacto.store');

// Preselección pública: convocatoria abierta, postulación con honeypot y consulta por código + cédula.
Route::prefix('preseleccion')->group(function () {
    Route::get('/activa', [PreseleccionPublicaController::class, 'activa'])
        ->name('publico.preseleccion.activa');
    Route::post('/solicitudes', [PreseleccionPublicaController::class, 'store'])
        ->middleware('throttle:preseleccion')
        ->name('publico.preseleccion.solicitudes.store');
    Route::post('/consultar', [PreseleccionPublicaController::class, 'consultar'])
        ->middleware('throttle:preseleccion.consulta')
        ->name('publico.preseleccion.consultar');
});
