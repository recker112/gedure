<?php

use App\Enums\Permission;
use App\Http\Controllers\Finanzas\CuentaBancariaController;
use Illuminate\Support\Facades\Route;

/**
 * Cuentas bancarias receptoras (docs/fases/fase-6-pagos.md §6.1).
 * Se carga dentro de `auth.full` con prefijo `/finanzas` (routes/api.php).
 */
$permisoVerCuentas = implode('|', [
    Permission::FinanzasConfiguracionUpdate->value,
    Permission::FinanzasPagoShow->value,
    Permission::FinanzasConciliacionCreate->value,
]);

Route::middleware('permission:'.$permisoVerCuentas)
    ->get('/cuentas-bancarias', [CuentaBancariaController::class, 'index'])
    ->name('finanzas.cuentas-bancarias.index');

Route::middleware('permission:'.Permission::FinanzasConfiguracionUpdate->value)->group(function () {
    Route::post('/cuentas-bancarias', [CuentaBancariaController::class, 'store'])->name('finanzas.cuentas-bancarias.store');
    Route::put('/cuentas-bancarias/{id}', [CuentaBancariaController::class, 'update'])
        ->whereNumber('id')
        ->name('finanzas.cuentas-bancarias.update');
});
