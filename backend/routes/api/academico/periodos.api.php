<?php

use App\Enums\Permission;
use App\Http\Controllers\Academico\PeriodoEscolarController;
use App\Http\Controllers\Academico\TransicionPeriodoController;
use Illuminate\Support\Facades\Route;

/**
 * Periodos escolares (docs/fases/fase-2-academico.md §4.1).
 * Se carga dentro de `auth.full` con prefijo `/academico` (routes/api.php).
 */
Route::middleware('permission:'.Permission::AcademicoPeriodoShow->value)->group(function () {
    Route::get('/periodos', [PeriodoEscolarController::class, 'index'])->name('academico.periodos.index');
    Route::get('/periodos/{id}', [PeriodoEscolarController::class, 'show'])->whereNumber('id')->name('academico.periodos.show');
});

Route::middleware('permission:'.Permission::AcademicoPeriodoCreate->value)->group(function () {
    Route::post('/periodos', [PeriodoEscolarController::class, 'store'])->name('academico.periodos.store');
});

Route::middleware('permission:'.Permission::AcademicoPeriodoUpdate->value)->group(function () {
    Route::patch('/periodos/{id}', [PeriodoEscolarController::class, 'update'])->whereNumber('id')->name('academico.periodos.update');
    Route::post('/periodos/{id}/activar', [PeriodoEscolarController::class, 'activar'])->whereNumber('id')->name('academico.periodos.activar');
    Route::post('/periodos/{id}/cerrar', [PeriodoEscolarController::class, 'cerrar'])->whereNumber('id')->name('academico.periodos.cerrar');
    Route::get('/periodos/{id}/transicion', [TransicionPeriodoController::class, 'preview'])->whereNumber('id')->name('academico.periodos.transicion.preview');
    Route::post('/periodos/{id}/transicion', [TransicionPeriodoController::class, 'ejecutar'])->whereNumber('id')->name('academico.periodos.transicion.ejecutar');
});

Route::middleware('permission:'.Permission::AcademicoPeriodoDestroy->value)->group(function () {
    Route::delete('/periodos/{id}', [PeriodoEscolarController::class, 'destroy'])->whereNumber('id')->name('academico.periodos.destroy');
});

Route::middleware('permission:'.Permission::AcademicoSeccionCreate->value)->group(function () {
    Route::post('/periodos/{id}/copiar-secciones', [PeriodoEscolarController::class, 'copiarSecciones'])->whereNumber('id')->name('academico.periodos.copiar-secciones');
});
