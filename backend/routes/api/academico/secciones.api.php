<?php

use App\Enums\Permission;
use App\Http\Controllers\Academico\SeccionController;
use Illuminate\Support\Facades\Route;

/**
 * Secciones y asignaciones profesor–materia–sección
 * (docs/fases/fase-2-academico.md §4.3).
 * Se carga dentro de `auth.full` con prefijo `/academico` (routes/api.php).
 */
Route::middleware('permission:'.Permission::AcademicoSeccionShow->value)->group(function () {
    Route::get('/secciones', [SeccionController::class, 'index'])->name('academico.secciones.index');
    Route::get('/secciones/{id}', [SeccionController::class, 'show'])->whereNumber('id')->name('academico.secciones.show');
});

Route::middleware('permission:'.Permission::AcademicoSeccionCreate->value)->group(function () {
    Route::post('/secciones', [SeccionController::class, 'store'])->name('academico.secciones.store');
});

Route::middleware('permission:'.Permission::AcademicoSeccionUpdate->value)->group(function () {
    Route::patch('/secciones/{id}', [SeccionController::class, 'update'])->whereNumber('id')->name('academico.secciones.update');
    Route::put('/secciones/{id}/asignaciones', [SeccionController::class, 'syncAsignaciones'])->whereNumber('id')->name('academico.secciones.asignaciones.sync');
});

Route::middleware('permission:'.Permission::AcademicoSeccionDestroy->value)->group(function () {
    Route::delete('/secciones/{id}', [SeccionController::class, 'destroy'])->whereNumber('id')->name('academico.secciones.destroy');
});
