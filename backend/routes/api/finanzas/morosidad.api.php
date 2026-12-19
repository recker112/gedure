<?php

use App\Enums\Permission;
use App\Http\Controllers\Finanzas\MorosidadController;
use Illuminate\Support\Facades\Route;

/**
 * Morosidad y exenciones temporales (docs/fases/fase-5-finanzas.md §6.1).
 * Se carga dentro de `auth.full` con prefijo `/finanzas` (routes/api.php).
 */
Route::middleware('permission:'.Permission::FinanzasDeudaShow->value)
    ->get('/morosidad', [MorosidadController::class, 'index'])
    ->name('finanzas.morosidad.index');

Route::middleware('permission:'.Permission::FinanzasDeudaUpdate->value)->group(function () {
    Route::post('/exenciones', [MorosidadController::class, 'storeExencion'])->name('finanzas.exenciones.store');
    Route::delete('/exenciones/{id}', [MorosidadController::class, 'destroyExencion'])
        ->whereNumber('id')
        ->name('finanzas.exenciones.destroy');
});
