<?php

use App\Enums\Permission;
use App\Http\Controllers\Notas\CierreNotasController;
use Illuminate\Support\Facades\Route;

/**
 * Revisiones finales, momentos de materias pendientes y calificación final de Primaria
 * (docs/fases/fase-3-notas.md §4.3).
 * Se carga dentro de `auth.full` con prefijo `/notas` (routes/api.php).
 */
$permisoVerRevisiones = implode('|', [
    Permission::NotasNotaShow->value,
    Permission::NotasRevisionUpdate->value,
]);

$permisoVerFinalPrimaria = implode('|', [
    Permission::NotasNotaShow->value,
    Permission::NotasNotaUpdate->value,
    Permission::NotasNotaCorregir->value,
]);

Route::middleware('permission:'.$permisoVerRevisiones)->group(function () {
    Route::get('/secciones/{seccionId}/revisiones', [CierreNotasController::class, 'revisiones'])
        ->whereNumber('seccionId')
        ->name('notas.secciones.revisiones');
});

Route::middleware('permission:'.Permission::NotasRevisionUpdate->value)->group(function () {
    Route::put('/inscripciones/{inscripcionId}/materias/{materiaId}/revision', [CierreNotasController::class, 'guardarRevision'])
        ->whereNumber(['inscripcionId', 'materiaId'])
        ->name('notas.revision.guardar');

    Route::post('/materias-pendientes/{id}/evaluaciones', [CierreNotasController::class, 'registrarPendiente'])
        ->whereNumber('id')
        ->name('notas.pendientes.evaluaciones.store');
});

Route::middleware('permission:'.$permisoVerFinalPrimaria)->group(function () {
    Route::get('/secciones/{seccionId}/final-primaria', [CierreNotasController::class, 'finalPrimaria'])
        ->whereNumber('seccionId')
        ->name('notas.secciones.final-primaria');
});

Route::middleware('permission:'.Permission::NotasNotaUpdate->value)->group(function () {
    Route::put('/secciones/{seccionId}/final-primaria', [CierreNotasController::class, 'guardarFinalPrimaria'])
        ->whereNumber('seccionId')
        ->name('notas.secciones.final-primaria.guardar');
});
