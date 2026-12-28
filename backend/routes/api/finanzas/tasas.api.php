<?php

use App\Enums\Permission;
use App\Http\Controllers\Finanzas\TasaCambioController;
use Illuminate\Support\Facades\Route;

/**
 * Tasa oficial del BCV e historial (docs/fases/fase-5-finanzas.md §6.1).
 * Se carga dentro de `auth.full` con prefijo `/finanzas` (routes/api.php).
 */
$permisoVerTasas = implode('|', [
    Permission::FinanzasTasaUpdate->value,
    Permission::FinanzasDeudaShow->value,
    Permission::FinanzasMonederoShow->value,
]);

Route::middleware('permission:'.$permisoVerTasas)
    ->get('/tasas', [TasaCambioController::class, 'index'])
    ->name('finanzas.tasas.index');

Route::middleware('permission:'.Permission::FinanzasTasaUpdate->value)->group(function () {
    Route::post('/tasas', [TasaCambioController::class, 'store'])->name('finanzas.tasas.store');
    Route::post('/tasas/sincronizar', [TasaCambioController::class, 'sincronizar'])
        ->middleware('throttle:10,1')
        ->name('finanzas.tasas.sincronizar');
});
