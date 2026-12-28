<?php

use App\Enums\Permission;
use App\Http\Controllers\Notas\SabanaController;
use Illuminate\Support\Facades\Route;

/**
 * Hub de notas, sábana digital por sección y exportación `.xlsx`
 * (docs/fases/fase-3-notas.md §4.4).
 * Se carga dentro de `auth.full` con prefijo `/notas` (routes/api.php).
 */
$permisoVerNotas = implode('|', [
    Permission::NotasNotaShow->value,
    Permission::NotasNotaUpdate->value,
    Permission::NotasNotaCorregir->value,
]);

Route::middleware('permission:'.$permisoVerNotas)->group(function () {
    Route::get('/panel', [SabanaController::class, 'panel'])->name('notas.panel');

    Route::get('/secciones/{seccionId}/sabana', [SabanaController::class, 'sabana'])
        ->whereNumber('seccionId')
        ->name('notas.secciones.sabana');
});

Route::middleware('permission:'.Permission::NotasSabanaExportar->value)->group(function () {
    Route::get('/secciones/{seccionId}/sabana/exportar', [SabanaController::class, 'exportar'])
        ->whereNumber('seccionId')
        ->name('notas.secciones.sabana.exportar');
});
