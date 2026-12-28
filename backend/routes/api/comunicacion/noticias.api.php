<?php

use App\Enums\Permission;
use App\Http\Controllers\Comunicacion\CarteleraNoticiaController;
use App\Http\Controllers\Comunicacion\NoticiaAdminController;
use Illuminate\Support\Facades\Route;

// Cartelera interna (cualquier usuario con sesión completa).
Route::prefix('cartelera')->group(function () {
    Route::get('/noticias', [CarteleraNoticiaController::class, 'index'])->name('comunicacion.cartelera.noticias.index');
    Route::get('/noticias/{slug}', [CarteleraNoticiaController::class, 'show'])->name('comunicacion.cartelera.noticias.show');
    Route::get('/noticias/{slug}/portada', [CarteleraNoticiaController::class, 'portada'])->name('comunicacion.cartelera.noticias.portada');
    Route::get('/noticias/{slug}/imagenes/{imagen}', [CarteleraNoticiaController::class, 'imagen'])
        ->whereNumber('imagen')
        ->name('comunicacion.cartelera.noticias.imagen');
});

// Administración de noticias.
Route::prefix('noticias')->group(function () {
    Route::get('/', [NoticiaAdminController::class, 'index'])
        ->middleware('permission:'.Permission::ComunicacionNoticiaShow->value)
        ->name('comunicacion.noticias.index');
    Route::post('/', [NoticiaAdminController::class, 'store'])
        ->middleware('permission:'.Permission::ComunicacionNoticiaCreate->value)
        ->name('comunicacion.noticias.store');
    Route::get('/{noticia}', [NoticiaAdminController::class, 'show'])
        ->whereNumber('noticia')
        ->middleware('permission:'.Permission::ComunicacionNoticiaShow->value)
        ->name('comunicacion.noticias.show');
    Route::put('/{noticia}', [NoticiaAdminController::class, 'update'])
        ->whereNumber('noticia')
        ->middleware('permission:'.Permission::ComunicacionNoticiaUpdate->value)
        ->name('comunicacion.noticias.update');
    Route::delete('/{noticia}', [NoticiaAdminController::class, 'destroy'])
        ->whereNumber('noticia')
        ->middleware('permission:'.Permission::ComunicacionNoticiaDestroy->value)
        ->name('comunicacion.noticias.destroy');

    Route::post('/{noticia}/publicar', [NoticiaAdminController::class, 'publicar'])
        ->whereNumber('noticia')
        ->middleware('permission:'.Permission::ComunicacionNoticiaUpdate->value)
        ->name('comunicacion.noticias.publicar');
    Route::post('/{noticia}/archivar', [NoticiaAdminController::class, 'archivar'])
        ->whereNumber('noticia')
        ->middleware('permission:'.Permission::ComunicacionNoticiaUpdate->value)
        ->name('comunicacion.noticias.archivar');

    Route::get('/{noticia}/portada', [NoticiaAdminController::class, 'portada'])
        ->whereNumber('noticia')
        ->middleware('permission:'.Permission::ComunicacionNoticiaShow->value)
        ->name('comunicacion.noticias.portada.show');
    Route::post('/{noticia}/portada', [NoticiaAdminController::class, 'subirPortada'])
        ->whereNumber('noticia')
        ->middleware('permission:'.Permission::ComunicacionNoticiaUpdate->value)
        ->name('comunicacion.noticias.portada.store');
    Route::delete('/{noticia}/portada', [NoticiaAdminController::class, 'eliminarPortada'])
        ->whereNumber('noticia')
        ->middleware('permission:'.Permission::ComunicacionNoticiaUpdate->value)
        ->name('comunicacion.noticias.portada.destroy');

    Route::patch('/{noticia}/imagenes/orden', [NoticiaAdminController::class, 'reordenarImagenes'])
        ->whereNumber('noticia')
        ->middleware('permission:'.Permission::ComunicacionNoticiaUpdate->value)
        ->name('comunicacion.noticias.imagenes.orden');
    Route::post('/{noticia}/imagenes', [NoticiaAdminController::class, 'agregarImagen'])
        ->whereNumber('noticia')
        ->middleware('permission:'.Permission::ComunicacionNoticiaUpdate->value)
        ->name('comunicacion.noticias.imagenes.store');
    Route::get('/{noticia}/imagenes/{imagen}', [NoticiaAdminController::class, 'imagen'])
        ->whereNumber('noticia')
        ->whereNumber('imagen')
        ->middleware('permission:'.Permission::ComunicacionNoticiaShow->value)
        ->name('comunicacion.noticias.imagenes.show');
    Route::delete('/{noticia}/imagenes/{imagen}', [NoticiaAdminController::class, 'eliminarImagen'])
        ->whereNumber('noticia')
        ->whereNumber('imagen')
        ->middleware('permission:'.Permission::ComunicacionNoticiaUpdate->value)
        ->name('comunicacion.noticias.imagenes.destroy');
});
