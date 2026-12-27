<?php

use App\Enums\Permission;
use App\Http\Controllers\MisFinanzas\MisFinanzasController;
use App\Http\Controllers\MisFinanzas\MisPagosController;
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
    Route::get('/cuentas-bancarias', [MisPagosController::class, 'cuentasBancarias'])->name('mis-finanzas.cuentas-bancarias.index');
    Route::get('/pagos', [MisPagosController::class, 'index'])->name('mis-finanzas.pagos.index');
    Route::get('/pagos/{id}/comprobante', [MisPagosController::class, 'comprobante'])
        ->whereNumber('id')
        ->name('mis-finanzas.pagos.comprobante');
});

Route::middleware('permission:'.Permission::MisFinanzasPagoCreate->value)->group(function () {
    Route::post('/pagos', [MisPagosController::class, 'store'])
        ->middleware('throttle:20,1')
        ->name('mis-finanzas.pagos.store');
    Route::post('/pagos/{id}/cancelar', [MisPagosController::class, 'cancelar'])
        ->whereNumber('id')
        ->name('mis-finanzas.pagos.cancelar');
});

Route::middleware('permission:'.Permission::MisFinanzasMonederoTransferir->value)->group(function () {
    Route::get('/transferencias/destinatario', [MisFinanzasController::class, 'buscarDestinatario'])
        ->middleware('throttle:20,1')
        ->name('mis-finanzas.transferencias.destinatario');
    Route::post('/transferencias', [MisFinanzasController::class, 'transferir'])
        ->middleware('throttle:10,1')
        ->name('mis-finanzas.transferencias.store');
});
