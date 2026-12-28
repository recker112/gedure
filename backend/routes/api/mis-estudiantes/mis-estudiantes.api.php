<?php

use App\Enums\Permission;
use App\Http\Controllers\MisEstudiantes\MisEstudiantesController;
use Illuminate\Support\Facades\Route;

/**
 * Módulo `mis-estudiantes` (vista del representante,
 * docs/fases/fase-1-usuarios.md §4.6 y docs/fases/fase-4-documentos.md §7.5).
 * Se carga dentro del grupo `auth.full` de routes/api.php.
 */
Route::middleware('permission:'.Permission::MisEstudiantesEstudianteShow->value)->group(function () {
    Route::get('/mis-estudiantes', [MisEstudiantesController::class, 'index'])
        ->name('mis-estudiantes.estudiante.index');
    Route::get('/mis-estudiantes/{id}', [MisEstudiantesController::class, 'show'])
        ->whereNumber('id')
        ->name('mis-estudiantes.estudiante.show');
    Route::get('/mis-estudiantes/{id}/notas', [MisEstudiantesController::class, 'notas'])
        ->whereNumber('id')
        ->name('mis-estudiantes.estudiante.notas');
    Route::get('/mis-estudiantes/{id}/boletas', [MisEstudiantesController::class, 'boletas'])
        ->whereNumber('id')
        ->name('mis-estudiantes.boletas.index');
    Route::get('/mis-estudiantes/{id}/boletas/{boletaId}/descargar', [MisEstudiantesController::class, 'descargarBoleta'])
        ->whereNumber(['id', 'boletaId'])
        ->name('mis-estudiantes.boletas.descargar');
});
