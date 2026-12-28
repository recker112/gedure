<?php

use App\Enums\Permission;
use App\Http\Controllers\Preseleccion\SolicitudAdminController;
use Illuminate\Support\Facades\Route;

$puedeVer = 'permission:'.Permission::PreseleccionSolicitudShow->value;
$puedeRevisar = 'permission:'.Permission::PreseleccionSolicitudRevisar->value;
$puedeAceptar = 'permission:'.Permission::PreseleccionSolicitudAceptar->value;

Route::prefix('solicitudes')->group(function () use ($puedeVer, $puedeRevisar, $puedeAceptar) {
    Route::get('/', [SolicitudAdminController::class, 'index'])
        ->middleware($puedeVer)
        ->name('preseleccion.solicitudes.index');
    Route::get('/exportar', [SolicitudAdminController::class, 'exportar'])
        ->middleware($puedeVer)
        ->name('preseleccion.solicitudes.exportar');
    Route::get('/{solicitud}', [SolicitudAdminController::class, 'show'])
        ->whereNumber('solicitud')
        ->middleware($puedeVer)
        ->name('preseleccion.solicitudes.show');
    Route::patch('/{solicitud}', [SolicitudAdminController::class, 'update'])
        ->whereNumber('solicitud')
        ->middleware($puedeRevisar)
        ->name('preseleccion.solicitudes.update');
    Route::post('/{solicitud}/estado', [SolicitudAdminController::class, 'cambiarEstado'])
        ->whereNumber('solicitud')
        ->middleware($puedeRevisar)
        ->name('preseleccion.solicitudes.estado');
    Route::post('/{solicitud}/citar', [SolicitudAdminController::class, 'citar'])
        ->whereNumber('solicitud')
        ->middleware($puedeRevisar)
        ->name('preseleccion.solicitudes.citar');
    Route::post('/{solicitud}/aceptar', [SolicitudAdminController::class, 'aceptar'])
        ->whereNumber('solicitud')
        ->middleware($puedeAceptar)
        ->name('preseleccion.solicitudes.aceptar');
    Route::post('/{solicitud}/rechazar', [SolicitudAdminController::class, 'rechazar'])
        ->whereNumber('solicitud')
        ->middleware($puedeRevisar)
        ->name('preseleccion.solicitudes.rechazar');
    Route::delete('/{solicitud}', [SolicitudAdminController::class, 'destroy'])
        ->whereNumber('solicitud')
        ->middleware($puedeRevisar)
        ->name('preseleccion.solicitudes.destroy');
});
