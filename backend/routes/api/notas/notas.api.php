<?php

use App\Enums\Permission;
use App\Http\Controllers\Notas\NotaLapsoController;
use Illuminate\Support\Facades\Route;

/**
 * Carga de notas definitivas de lapso, correcciones post-cierre e historial
 * (docs/fases/fase-3-notas.md §4.1).
 * Se carga dentro de `auth.full` con prefijo `/notas` (routes/api.php).
 */
$permisoVerNotas = implode('|', [
    Permission::NotasNotaShow->value,
    Permission::NotasNotaUpdate->value,
    Permission::NotasNotaCorregir->value,
]);

Route::middleware('permission:'.$permisoVerNotas)->group(function () {
    Route::get('/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}', [NotaLapsoController::class, 'planilla'])
        ->whereNumber(['seccionId', 'materiaId', 'lapsoId'])
        ->name('notas.lapso.planilla');

    Route::get('/secciones/{seccionId}/historial', [NotaLapsoController::class, 'historial'])
        ->whereNumber('seccionId')
        ->name('notas.secciones.historial');
});

Route::middleware('permission:'.Permission::NotasNotaUpdate->value)->group(function () {
    Route::put('/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}', [NotaLapsoController::class, 'guardar'])
        ->whereNumber(['seccionId', 'materiaId', 'lapsoId'])
        ->name('notas.lapso.guardar');
});

Route::middleware('permission:'.Permission::NotasNotaCorregir->value)->group(function () {
    Route::patch('/lapso/{id}/corregir', [NotaLapsoController::class, 'corregir'])
        ->whereNumber('id')
        ->name('notas.lapso.corregir');

    Route::post('/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/corregir', [NotaLapsoController::class, 'corregirEnPlanilla'])
        ->whereNumber(['seccionId', 'materiaId', 'lapsoId'])
        ->name('notas.lapso.corregir.planilla');
});
