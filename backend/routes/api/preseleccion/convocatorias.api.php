<?php

use App\Enums\Permission;
use App\Http\Controllers\Preseleccion\ConvocatoriaAdminController;
use Illuminate\Support\Facades\Route;

$puedeVer = 'permission:'.Permission::PreseleccionConvocatoriaShow->value.'|'.Permission::PreseleccionSolicitudShow->value;
$puedeEditar = 'permission:'.Permission::PreseleccionConvocatoriaUpdate->value;

Route::prefix('convocatorias')->group(function () use ($puedeVer, $puedeEditar) {
    Route::get('/', [ConvocatoriaAdminController::class, 'index'])
        ->middleware($puedeVer)
        ->name('preseleccion.convocatorias.index');
    Route::post('/', [ConvocatoriaAdminController::class, 'store'])
        ->middleware($puedeEditar)
        ->name('preseleccion.convocatorias.store');
    Route::get('/{convocatoria}', [ConvocatoriaAdminController::class, 'show'])
        ->whereNumber('convocatoria')
        ->middleware($puedeVer)
        ->name('preseleccion.convocatorias.show');
    Route::put('/{convocatoria}', [ConvocatoriaAdminController::class, 'update'])
        ->whereNumber('convocatoria')
        ->middleware($puedeEditar)
        ->name('preseleccion.convocatorias.update');
    Route::post('/{convocatoria}/abrir', [ConvocatoriaAdminController::class, 'abrir'])
        ->whereNumber('convocatoria')
        ->middleware($puedeEditar)
        ->name('preseleccion.convocatorias.abrir');
    Route::post('/{convocatoria}/cerrar', [ConvocatoriaAdminController::class, 'cerrar'])
        ->whereNumber('convocatoria')
        ->middleware($puedeEditar)
        ->name('preseleccion.convocatorias.cerrar');
    Route::delete('/{convocatoria}', [ConvocatoriaAdminController::class, 'destroy'])
        ->whereNumber('convocatoria')
        ->middleware($puedeEditar)
        ->name('preseleccion.convocatorias.destroy');
});
