<?php

use App\Enums\Permission;
use App\Http\Controllers\Finanzas\ConciliacionBancariaController;
use Illuminate\Support\Facades\Route;

/**
 * Conciliaciones bancarias (docs/fases/fase-6-pagos.md §6.1).
 * Se carga dentro de `auth.full` con prefijo `/finanzas` (routes/api.php).
 */
Route::middleware('permission:'.Permission::FinanzasConciliacionCreate->value)->group(function () {
    Route::get('/conciliaciones/plantilla', [ConciliacionBancariaController::class, 'plantilla'])
        ->name('finanzas.conciliaciones.plantilla');
    Route::post('/conciliaciones/previsualizar', [ConciliacionBancariaController::class, 'previsualizar'])
        ->name('finanzas.conciliaciones.previsualizar');
    Route::post('/conciliaciones', [ConciliacionBancariaController::class, 'store'])
        ->name('finanzas.conciliaciones.store');
});

$permisoVerConciliaciones = implode('|', [
    Permission::FinanzasPagoShow->value,
    Permission::FinanzasConciliacionCreate->value,
]);

Route::middleware('permission:'.$permisoVerConciliaciones)->group(function () {
    Route::get('/conciliaciones', [ConciliacionBancariaController::class, 'index'])
        ->name('finanzas.conciliaciones.index');
    Route::get('/conciliaciones/{id}', [ConciliacionBancariaController::class, 'show'])
        ->whereNumber('id')
        ->name('finanzas.conciliaciones.show');
});

Route::middleware('permission:'.Permission::FinanzasPagoVerificar->value)
    ->post('/conciliaciones/reconciliar', [ConciliacionBancariaController::class, 'reconciliar'])
    ->name('finanzas.conciliaciones.reconciliar');
