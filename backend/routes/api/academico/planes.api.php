<?php

use App\Enums\Permission;
use App\Http\Controllers\Academico\GradoController;
use App\Http\Controllers\Academico\PlanEstudioController;
use Illuminate\Support\Facades\Route;

/**
 * Planes de estudio, grados y pensum (docs/fases/fase-2-academico.md §4.2).
 * Se carga dentro de `auth.full` con prefijo `/academico` (routes/api.php).
 */
Route::middleware('permission:'.Permission::AcademicoPlanShow->value)->group(function () {
    Route::get('/planes-estudio', [PlanEstudioController::class, 'index'])->name('academico.planes.index');
    Route::get('/planes-estudio/{id}', [PlanEstudioController::class, 'show'])->whereNumber('id')->name('academico.planes.show');
});

Route::middleware('permission:'.Permission::AcademicoPlanCreate->value)->group(function () {
    Route::post('/planes-estudio', [PlanEstudioController::class, 'store'])->name('academico.planes.store');
    Route::post('/planes-estudio/{id}/grados', [GradoController::class, 'store'])->whereNumber('id')->name('academico.grados.store');
    Route::post('/planes-estudio/{id}/grados/plantilla', [GradoController::class, 'plantilla'])->whereNumber('id')->name('academico.grados.plantilla');
});

Route::middleware('permission:'.Permission::AcademicoPlanUpdate->value)->group(function () {
    Route::patch('/planes-estudio/{id}', [PlanEstudioController::class, 'update'])->whereNumber('id')->name('academico.planes.update');
    Route::patch('/grados/{id}', [GradoController::class, 'update'])->whereNumber('id')->name('academico.grados.update');
    Route::put('/grados/{id}/pensum', [GradoController::class, 'syncPensum'])->whereNumber('id')->name('academico.grados.pensum.sync');
});

Route::middleware('permission:'.Permission::AcademicoPlanDestroy->value)->group(function () {
    Route::delete('/planes-estudio/{id}', [PlanEstudioController::class, 'destroy'])->whereNumber('id')->name('academico.planes.destroy');
    Route::delete('/grados/{id}', [GradoController::class, 'destroy'])->whereNumber('id')->name('academico.grados.destroy');
});
