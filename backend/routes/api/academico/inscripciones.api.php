<?php

use App\Enums\Permission;
use App\Http\Controllers\Academico\InscripcionController;
use App\Http\Controllers\Academico\MateriaPendienteController;
use Illuminate\Support\Facades\Route;

/**
 * Inscripciones y materias pendientes (docs/fases/fase-2-academico.md §4.3).
 * Se carga dentro de `auth.full` con prefijo `/academico` (routes/api.php).
 */
Route::middleware('permission:'.Permission::AcademicoSeccionShow->value)->group(function () {
    Route::get('/secciones/{id}/inscripciones', [InscripcionController::class, 'index'])
        ->whereNumber('id')
        ->name('academico.secciones.inscripciones.index');
});

Route::middleware('permission:'.Permission::AcademicoInscripcionCreate->value)->group(function () {
    Route::post('/secciones/{id}/inscripciones', [InscripcionController::class, 'store'])
        ->whereNumber('id')
        ->name('academico.secciones.inscripciones.store');
    Route::post('/inscripciones/{id}/materias-pendientes', [MateriaPendienteController::class, 'store'])
        ->whereNumber('id')
        ->name('academico.inscripciones.pendientes.store');
});

Route::middleware('permission:'.Permission::AcademicoInscripcionUpdate->value)->group(function () {
    Route::post('/secciones/{id}/inscripciones/ordenar-lista', [InscripcionController::class, 'ordenarLista'])
        ->whereNumber('id')
        ->name('academico.secciones.inscripciones.ordenar');
    Route::patch('/inscripciones/{id}', [InscripcionController::class, 'update'])
        ->whereNumber('id')
        ->name('academico.inscripciones.update');
    Route::patch('/materias-pendientes/{id}', [MateriaPendienteController::class, 'update'])
        ->whereNumber('id')
        ->name('academico.pendientes.update');
});

Route::middleware('permission:'.Permission::AcademicoInscripcionDestroy->value)->group(function () {
    Route::delete('/inscripciones/{id}', [InscripcionController::class, 'destroy'])
        ->whereNumber('id')
        ->name('academico.inscripciones.destroy');
    Route::delete('/materias-pendientes/{id}', [MateriaPendienteController::class, 'destroy'])
        ->whereNumber('id')
        ->name('academico.pendientes.destroy');
});
