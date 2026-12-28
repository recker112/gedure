<?php

use App\Enums\Permission;
use App\Http\Controllers\Comunicacion\SoporteAdminController;
use Illuminate\Support\Facades\Route;

Route::prefix('soporte')->group(function () {
    Route::get('/', [SoporteAdminController::class, 'index'])
        ->middleware('permission:'.Permission::ComunicacionSoporteShow->value)
        ->name('comunicacion.soporte.index');
    Route::get('/{reporte}', [SoporteAdminController::class, 'show'])
        ->whereNumber('reporte')
        ->middleware('permission:'.Permission::ComunicacionSoporteShow->value)
        ->name('comunicacion.soporte.show');
    Route::patch('/{reporte}', [SoporteAdminController::class, 'update'])
        ->whereNumber('reporte')
        ->middleware('permission:'.Permission::ComunicacionSoporteUpdate->value)
        ->name('comunicacion.soporte.update');
});
