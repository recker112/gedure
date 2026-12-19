<?php

use App\Enums\Permission;
use App\Http\Controllers\Finanzas\LoteDeudaController;
use Illuminate\Support\Facades\Route;

/**
 * Lotes masivos de deuda (docs/fases/fase-5-finanzas.md §6.1).
 * Se carga dentro de `auth.full` con prefijo `/finanzas` (routes/api.php).
 */
Route::middleware('permission:'.Permission::FinanzasDeudaShow->value)->group(function () {
    Route::get('/lotes', [LoteDeudaController::class, 'index'])->name('finanzas.lotes.index');
    Route::get('/lotes/{id}', [LoteDeudaController::class, 'show'])->whereNumber('id')->name('finanzas.lotes.show');
});

Route::middleware('permission:'.Permission::FinanzasDeudaCreate->value)->group(function () {
    Route::post('/lotes/previsualizar', [LoteDeudaController::class, 'previsualizar'])->name('finanzas.lotes.previsualizar');
    Route::post('/lotes', [LoteDeudaController::class, 'store'])->name('finanzas.lotes.store');
});
