<?php

use App\Enums\Permission;
use App\Http\Controllers\Usuarios\EstudianteController;
use App\Http\Controllers\Usuarios\RepresentacionController;
use Illuminate\Support\Facades\Route;

/**
 * Estudiantes y vínculos con representantes (docs/fases/fase-1-usuarios.md §4.5).
 * Se carga dentro de `auth.full` (routes/api.php), sin prefijo de módulo.
 */
Route::middleware('permission:'.Permission::UsuariosEstudianteExportar->value)->group(function () {
    Route::get('/estudiantes/exportar', [EstudianteController::class, 'exportar'])->name('usuarios.estudiantes.exportar');
});

Route::middleware('permission:'.Permission::UsuariosEstudianteShow->value)->group(function () {
    Route::get('/estudiantes', [EstudianteController::class, 'index'])->name('usuarios.estudiantes.index');
    Route::get('/estudiantes/{id}', [EstudianteController::class, 'show'])->whereNumber('id')->name('usuarios.estudiantes.show');
});

Route::middleware('permission:'.Permission::UsuariosEstudianteCreate->value)->group(function () {
    Route::post('/estudiantes', [EstudianteController::class, 'store'])->name('usuarios.estudiantes.store');
});

Route::middleware('permission:'.Permission::UsuariosEstudianteUpdate->value)->group(function () {
    Route::patch('/estudiantes/{id}', [EstudianteController::class, 'update'])->whereNumber('id')->name('usuarios.estudiantes.update');
    Route::post('/estudiantes/{id}/representantes', [RepresentacionController::class, 'store'])
        ->whereNumber('id')
        ->name('usuarios.estudiantes.representantes.store');
    Route::patch('/estudiantes/{id}/representantes/{userId}', [RepresentacionController::class, 'update'])
        ->whereNumber(['id', 'userId'])
        ->name('usuarios.estudiantes.representantes.update');
    Route::delete('/estudiantes/{id}/representantes/{userId}', [RepresentacionController::class, 'destroy'])
        ->whereNumber(['id', 'userId'])
        ->name('usuarios.estudiantes.representantes.destroy');
});

Route::middleware('permission:'.Permission::UsuariosEstudianteDestroy->value)->group(function () {
    Route::delete('/estudiantes/{id}', [EstudianteController::class, 'destroy'])->whereNumber('id')->name('usuarios.estudiantes.destroy');
});
