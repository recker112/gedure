<?php

use App\Enums\Permission;
use App\Http\Controllers\Finanzas\MovimientoBancarioController;
use App\Http\Controllers\Finanzas\PagoAdminController;
use Illuminate\Support\Facades\Route;

/**
 * Administración de pagos reportados y movimientos bancarios
 * (docs/fases/fase-6-pagos.md §6.1). Se carga dentro de `auth.full` con
 * prefijo `/finanzas` (routes/api.php).
 */
Route::middleware('permission:'.Permission::FinanzasPagoShow->value)->group(function () {
    Route::get('/pagos', [PagoAdminController::class, 'index'])->name('finanzas.pagos.index');
    Route::get('/pagos/{id}', [PagoAdminController::class, 'show'])->whereNumber('id')->name('finanzas.pagos.show');
    Route::get('/pagos/{id}/comprobante', [PagoAdminController::class, 'comprobante'])->whereNumber('id')->name('finanzas.pagos.comprobante');
    Route::get('/movimientos-bancarios', [MovimientoBancarioController::class, 'index'])->name('finanzas.movimientos-bancarios.index');
});

Route::middleware('permission:'.Permission::FinanzasPagoVerificar->value)->group(function () {
    Route::post('/pagos/{id}/aprobar', [PagoAdminController::class, 'aprobar'])->whereNumber('id')->name('finanzas.pagos.aprobar');
    Route::post('/pagos/{id}/rechazar', [PagoAdminController::class, 'rechazar'])->whereNumber('id')->name('finanzas.pagos.rechazar');
    Route::post('/movimientos-bancarios/{id}/ignorar', [MovimientoBancarioController::class, 'ignorar'])->whereNumber('id')->name('finanzas.movimientos-bancarios.ignorar');
    Route::post('/movimientos-bancarios/{id}/restaurar', [MovimientoBancarioController::class, 'restaurar'])->whereNumber('id')->name('finanzas.movimientos-bancarios.restaurar');
});
