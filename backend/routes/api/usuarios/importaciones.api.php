<?php

use App\Enums\Permission;
use App\Http\Controllers\Usuarios\ImportacionController;
use App\Http\Controllers\Usuarios\PlantillaImportacionController;
use Illuminate\Support\Facades\Route;

/**
 * Plantillas e importaciones masivas (docs/fases/fase-1-usuarios.md §4.7).
 * Se carga dentro de `auth.full` (routes/api.php), sin prefijo de módulo.
 */
Route::middleware('permission:'.Permission::UsuariosUsuarioImportar->value)->group(function () {
    Route::get('/importaciones/plantilla', PlantillaImportacionController::class)->name('usuarios.importaciones.plantilla');
    Route::get('/importaciones', [ImportacionController::class, 'index'])->name('usuarios.importaciones.index');
    Route::post('/importaciones', [ImportacionController::class, 'store'])->name('usuarios.importaciones.store');
    Route::get('/importaciones/{id}', [ImportacionController::class, 'show'])->whereNumber('id')->name('usuarios.importaciones.show');
    Route::get('/importaciones/{id}/filas', [ImportacionController::class, 'filas'])->whereNumber('id')->name('usuarios.importaciones.filas');
    Route::post('/importaciones/{id}/confirmar', [ImportacionController::class, 'confirmar'])->whereNumber('id')->name('usuarios.importaciones.confirmar');
    Route::delete('/importaciones/{id}', [ImportacionController::class, 'destroy'])->whereNumber('id')->name('usuarios.importaciones.destroy');
    Route::get('/importaciones/{id}/errores', [ImportacionController::class, 'errores'])->whereNumber('id')->name('usuarios.importaciones.errores');
});
