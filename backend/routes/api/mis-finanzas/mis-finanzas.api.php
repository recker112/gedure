<?php

use App\Enums\Permission;
use App\Http\Controllers\MisFinanzas\MisFinanzasController;
use Illuminate\Support\Facades\Route;

/**
 * Autoservicio financiero del representante (`/api/v1/mis-finanzas`,
 * docs/fases/fase-5-finanzas.md §6.2). Se carga dentro de `auth.full`.
 */
Route::middleware('permission:'.Permission::MisFinanzasCuentaShow->value)->group(function () {
    Route::get('/resumen', [MisFinanzasController::class, 'resumen'])->name('mis-finanzas.resumen');
    Route::get('/deudas', [MisFinanzasController::class, 'deudas'])->name('mis-finanzas.deudas.index');
    Route::post('/deudas/{id}/pagar', [MisFinanzasController::class, 'pagar'])
        ->whereNumber('id')
        ->name('mis-finanzas.deudas.pagar');
    Route::get('/movimientos', [MisFinanzasController::class, 'movimientos'])->name('mis-finanzas.movimientos.index');
});

Route::middleware('permission:'.Permission::MisFinanzasMonederoTransferir->value)->group(function () {
    Route::get('/transferencias/destinatario', [MisFinanzasController::class, 'buscarDestinatario'])
        ->middleware('throttle:20,1')
        ->name('mis-finanzas.transferencias.destinatario');
    Route::post('/transferencias', [MisFinanzasController::class, 'transferir'])
        ->middleware('throttle:10,1')
        ->name('mis-finanzas.transferencias.store');
});
