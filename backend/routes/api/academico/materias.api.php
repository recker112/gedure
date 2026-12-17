<?php

use App\Enums\Permission;
use App\Http\Controllers\Academico\MateriaController;
use Illuminate\Support\Facades\Route;

/**
 * Catálogo único de materias (docs/fases/fase-2-academico.md §4.2).
 * Se carga dentro de `auth.full` con prefijo `/academico` (routes/api.php).
 */
Route::middleware('permission:'.Permission::AcademicoPlanShow->value)->group(function () {
    Route::get('/materias', [MateriaController::class, 'index'])->name('academico.materias.index');
});

Route::middleware('permission:'.Permission::AcademicoPlanCreate->value)->group(function () {
    Route::post('/materias', [MateriaController::class, 'store'])->name('academico.materias.store');
});

Route::middleware('permission:'.Permission::AcademicoPlanUpdate->value)->group(function () {
    Route::patch('/materias/{id}', [MateriaController::class, 'update'])->whereNumber('id')->name('academico.materias.update');
});

Route::middleware('permission:'.Permission::AcademicoPlanDestroy->value)->group(function () {
    Route::delete('/materias/{id}', [MateriaController::class, 'destroy'])->whereNumber('id')->name('academico.materias.destroy');
});
