<?php

use App\Enums\Permission;
use App\Http\Controllers\Academico\LapsoController;
use Illuminate\Support\Facades\Route;

/**
 * Lapsos de un periodo escolar (docs/fases/fase-2-academico.md §4.1).
 * Se carga dentro de `auth.full` con prefijo `/academico` (routes/api.php).
 */
Route::middleware('permission:'.Permission::AcademicoPeriodoUpdate->value)->group(function () {
    Route::patch('/lapsos/{id}', [LapsoController::class, 'update'])->whereNumber('id')->name('academico.lapsos.update');
});

Route::middleware('permission:'.Permission::AcademicoLapsoAbrir->value)->group(function () {
    Route::post('/lapsos/{id}/activar', [LapsoController::class, 'activar'])->whereNumber('id')->name('academico.lapsos.activar');
    Route::post('/lapsos/{id}/abrir-carga', [LapsoController::class, 'abrirCarga'])->whereNumber('id')->name('academico.lapsos.abrir-carga');
});

Route::middleware('permission:'.Permission::AcademicoLapsoCerrar->value)->group(function () {
    Route::post('/lapsos/{id}/cerrar-carga', [LapsoController::class, 'cerrarCarga'])->whereNumber('id')->name('academico.lapsos.cerrar-carga');
    Route::post('/lapsos/{id}/cerrar', [LapsoController::class, 'cerrar'])->whereNumber('id')->name('academico.lapsos.cerrar');
});
