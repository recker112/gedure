<?php

use App\Enums\Permission;
use App\Http\Controllers\Documentos\BoletaController;
use Illuminate\Support\Facades\Route;

/**
 * Boletas escolares acumulativas en PDF (docs/fases/fase-4-documentos.md §7.2).
 * Se carga dentro de `auth.full` con prefijo `/documentos` (routes/api.php).
 */
$permisoVerBoletas = implode('|', [
    Permission::DocumentosBoletaShow->value,
    Permission::DocumentosBoletaGenerar->value,
    Permission::DocumentosBoletaPublicar->value,
]);

$permisoLoteYZip = implode('|', [
    Permission::DocumentosBoletaShow->value,
    Permission::DocumentosBoletaGenerar->value,
]);

Route::middleware('permission:'.$permisoVerBoletas)->group(function () {
    Route::get('/boletas/secciones/{seccionId}', [BoletaController::class, 'seccion'])
        ->whereNumber('seccionId')
        ->name('documentos.boletas.seccion');

    Route::get('/boletas/{boletaId}/descargar', [BoletaController::class, 'descargar'])
        ->whereNumber('boletaId')
        ->name('documentos.boletas.descargar');
});

Route::middleware('permission:'.$permisoLoteYZip)->group(function () {
    Route::get('/boletas/lotes/{loteId}', [BoletaController::class, 'verLote'])
        ->whereNumber('loteId')
        ->name('documentos.boletas.lote');

    Route::get('/boletas/secciones/{seccionId}/zip', [BoletaController::class, 'descargarZip'])
        ->whereNumber('seccionId')
        ->name('documentos.boletas.zip');
});

Route::middleware('permission:'.Permission::DocumentosBoletaGenerar->value)->group(function () {
    Route::post('/boletas/secciones/{seccionId}/lotes', [BoletaController::class, 'encolarSeccion'])
        ->whereNumber('seccionId')
        ->name('documentos.boletas.encolar-seccion');

    Route::post('/boletas/periodos/{periodoId}/lotes', [BoletaController::class, 'encolarPeriodo'])
        ->whereNumber('periodoId')
        ->name('documentos.boletas.encolar-periodo');

    Route::post('/boletas/inscripciones/{inscripcionId}', [BoletaController::class, 'generarIndividual'])
        ->whereNumber('inscripcionId')
        ->name('documentos.boletas.generar-individual');
});

Route::middleware('permission:'.Permission::DocumentosBoletaPublicar->value)->group(function () {
    Route::post('/boletas/secciones/{seccionId}/publicar', [BoletaController::class, 'publicarSeccion'])
        ->whereNumber('seccionId')
        ->name('documentos.boletas.publicar-seccion');

    Route::post('/boletas/secciones/{seccionId}/despublicar', [BoletaController::class, 'despublicarSeccion'])
        ->whereNumber('seccionId')
        ->name('documentos.boletas.despublicar-seccion');

    Route::post('/boletas/periodos/{periodoId}/publicar', [BoletaController::class, 'publicarPeriodo'])
        ->whereNumber('periodoId')
        ->name('documentos.boletas.publicar-periodo');

    Route::post('/boletas/periodos/{periodoId}/despublicar', [BoletaController::class, 'despublicarPeriodo'])
        ->whereNumber('periodoId')
        ->name('documentos.boletas.despublicar-periodo');

    Route::post('/boletas/{boletaId}/publicar', [BoletaController::class, 'publicarBoleta'])
        ->whereNumber('boletaId')
        ->name('documentos.boletas.publicar');

    Route::post('/boletas/{boletaId}/despublicar', [BoletaController::class, 'despublicarBoleta'])
        ->whereNumber('boletaId')
        ->name('documentos.boletas.despublicar');
});
