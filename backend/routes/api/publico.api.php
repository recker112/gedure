<?php

use App\Http\Controllers\Comunicacion\ContactoPublicoController;
use App\Http\Controllers\Comunicacion\NoticiaPublicaController;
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
