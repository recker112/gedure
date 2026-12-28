<?php

use App\Enums\Permission;
use App\Http\Controllers\Notas\CuadernoController;
use Illuminate\Support\Facades\Route;

/**
 * Cuaderno de evaluaciones parciales opcional (docs/fases/fase-3-notas.md §4.2).
 * Se carga dentro de `auth.full` con prefijo `/notas` (routes/api.php).
 */
$permisoVerNotas = implode('|', [
    Permission::NotasNotaShow->value,
    Permission::NotasNotaUpdate->value,
    Permission::NotasNotaCorregir->value,
]);

Route::prefix('cuaderno')->group(function () use ($permisoVerNotas) {
    Route::middleware('permission:'.$permisoVerNotas)->group(function () {
        Route::get('/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}', [CuadernoController::class, 'show'])
            ->whereNumber(['seccionId', 'materiaId', 'lapsoId'])
            ->name('notas.cuaderno.show');
    });

    Route::middleware('permission:'.Permission::NotasNotaUpdate->value)->group(function () {
        Route::post('/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/evaluaciones', [CuadernoController::class, 'storeEvaluacion'])
            ->whereNumber(['seccionId', 'materiaId', 'lapsoId'])
            ->name('notas.cuaderno.evaluaciones.store');

        Route::patch('/evaluaciones/{id}', [CuadernoController::class, 'updateEvaluacion'])
            ->whereNumber('id')
            ->name('notas.cuaderno.evaluaciones.update');

        Route::delete('/evaluaciones/{id}', [CuadernoController::class, 'destroyEvaluacion'])
            ->whereNumber('id')
            ->name('notas.cuaderno.evaluaciones.destroy');

        Route::put('/evaluaciones/{id}/calificaciones', [CuadernoController::class, 'guardarCalificaciones'])
            ->whereNumber('id')
            ->name('notas.cuaderno.calificaciones.guardar');

        Route::post('/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/volcar', [CuadernoController::class, 'volcar'])
            ->whereNumber(['seccionId', 'materiaId', 'lapsoId'])
            ->name('notas.cuaderno.volcar');
    });
});
