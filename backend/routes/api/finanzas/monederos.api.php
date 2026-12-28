<?php

use App\Enums\Permission;
use App\Http\Controllers\Finanzas\MonederoController;
use Illuminate\Support\Facades\Route;

/**
 * Monederos y transferencias entre cuentas (docs/fases/fase-5-finanzas.md §6.1).
 * Se carga dentro de `auth.full` con prefijo `/finanzas` (routes/api.php).
 */
Route::middleware('permission:'.Permission::FinanzasMonederoShow->value)->group(function () {
    Route::get('/monederos', [MonederoController::class, 'index'])->name('finanzas.monederos.index');
    Route::get('/monederos/{userId}', [MonederoController::class, 'show'])
        ->whereNumber('userId')
        ->name('finanzas.monederos.show');
});

Route::middleware('permission:'.Permission::FinanzasMonederoUpdate->value)
    ->post('/monederos/{userId}/ajuste', [MonederoController::class, 'ajuste'])
    ->whereNumber('userId')
    ->name('finanzas.monederos.ajuste');

Route::middleware('permission:'.Permission::FinanzasMonederoTransferir->value)
    ->post('/monederos/transferir', [MonederoController::class, 'transferir'])
    ->name('finanzas.monederos.transferir');
