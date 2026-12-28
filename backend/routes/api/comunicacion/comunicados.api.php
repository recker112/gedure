<?php

use App\Enums\Permission;
use App\Http\Controllers\Comunicacion\CarteleraComunicadoController;
use App\Http\Controllers\Comunicacion\ComunicadoAdminController;
use Illuminate\Support\Facades\Route;

// Cartelera interna de comunicados (cualquier usuario con sesión completa).
Route::prefix('cartelera')->group(function () {
    Route::get('/comunicados', [CarteleraComunicadoController::class, 'index'])
        ->name('comunicacion.cartelera.comunicados.index');
    Route::get('/comunicados/{comunicado}', [CarteleraComunicadoController::class, 'show'])
        ->whereNumber('comunicado')
        ->name('comunicacion.cartelera.comunicados.show');
});

// Administración de comunicados.
Route::prefix('comunicados')->group(function () {
    Route::post('/preview-audiencia', [ComunicadoAdminController::class, 'previewAudiencia'])
        ->middleware('permission:'.Permission::ComunicacionComunicadoCreate->value.'|'.Permission::ComunicacionComunicadoUpdate->value)
        ->name('comunicacion.comunicados.preview');

    Route::get('/', [ComunicadoAdminController::class, 'index'])
        ->middleware('permission:'.Permission::ComunicacionComunicadoShow->value)
        ->name('comunicacion.comunicados.index');
    Route::post('/', [ComunicadoAdminController::class, 'store'])
        ->middleware('permission:'.Permission::ComunicacionComunicadoCreate->value)
        ->name('comunicacion.comunicados.store');
    Route::get('/{comunicado}', [ComunicadoAdminController::class, 'show'])
        ->whereNumber('comunicado')
        ->middleware('permission:'.Permission::ComunicacionComunicadoShow->value)
        ->name('comunicacion.comunicados.show');
    Route::put('/{comunicado}', [ComunicadoAdminController::class, 'update'])
        ->whereNumber('comunicado')
        ->middleware('permission:'.Permission::ComunicacionComunicadoUpdate->value)
        ->name('comunicacion.comunicados.update');
    Route::delete('/{comunicado}', [ComunicadoAdminController::class, 'destroy'])
        ->whereNumber('comunicado')
        ->middleware('permission:'.Permission::ComunicacionComunicadoDestroy->value)
        ->name('comunicacion.comunicados.destroy');

    Route::post('/{comunicado}/publicar', [ComunicadoAdminController::class, 'publicar'])
        ->whereNumber('comunicado')
        ->middleware('permission:'.Permission::ComunicacionComunicadoUpdate->value)
        ->name('comunicacion.comunicados.publicar');
    Route::post('/{comunicado}/archivar', [ComunicadoAdminController::class, 'archivar'])
        ->whereNumber('comunicado')
        ->middleware('permission:'.Permission::ComunicacionComunicadoUpdate->value)
        ->name('comunicacion.comunicados.archivar');
    Route::get('/{comunicado}/lecturas', [ComunicadoAdminController::class, 'lecturas'])
        ->whereNumber('comunicado')
        ->middleware('permission:'.Permission::ComunicacionComunicadoShow->value)
        ->name('comunicacion.comunicados.lecturas');
});
