<?php

use App\Enums\Permission;
use App\Http\Controllers\Finanzas\DeudaController;
use Illuminate\Support\Facades\Route;

/**
 * Deudas, resumen, abonos, exoneraciones y anulaciones (docs/fases/fase-5-finanzas.md §6.1).
 * Se carga dentro de `auth.full` con prefijo `/finanzas` (routes/api.php).
 */
Route::middleware('permission:'.Permission::FinanzasDeudaShow->value)->group(function () {
    Route::get('/resumen', [DeudaController::class, 'resumen'])->name('finanzas.resumen');
    Route::get('/deudas', [DeudaController::class, 'index'])->name('finanzas.deudas.index');
    Route::get('/deudas/por-estudiante', [DeudaController::class, 'porEstudiante'])->name('finanzas.deudas.por-estudiante');
    Route::get('/deudas/{id}', [DeudaController::class, 'show'])->whereNumber('id')->name('finanzas.deudas.show');
});

Route::middleware('permission:'.Permission::FinanzasDeudaCreate->value)
    ->post('/deudas', [DeudaController::class, 'store'])
    ->name('finanzas.deudas.store');

Route::middleware('permission:'.Permission::FinanzasDeudaCreate->value)
    ->get('/representantes', [DeudaController::class, 'representantes'])
    ->name('finanzas.representantes.index');

Route::middleware('permission:'.Permission::FinanzasDeudaUpdate->value)->group(function () {
    Route::post('/deudas/{id}/abonos', [DeudaController::class, 'abonar'])->whereNumber('id')->name('finanzas.deudas.abonar');
    Route::post('/deudas/{id}/exonerar', [DeudaController::class, 'exonerar'])->whereNumber('id')->name('finanzas.deudas.exonerar');
    Route::post('/deudas/{id}/anular', [DeudaController::class, 'anular'])->whereNumber('id')->name('finanzas.deudas.anular');
});
