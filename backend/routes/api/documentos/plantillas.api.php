<?php

use App\Enums\Permission;
use App\Http\Controllers\Documentos\PlantillaDocumentoController;
use Illuminate\Support\Facades\Route;

/**
 * Plantillas Word (`.docx`) oficiales del MPPE y constancias
 * (docs/fases/fase-4-documentos.md §7.3).
 * Se carga dentro de `auth.full` con prefijo `/documentos` (routes/api.php).
 */
$permisoVerPlantillas = implode('|', [
    Permission::DocumentosPlantillaUpdate->value,
    Permission::DocumentosOficialGenerar->value,
]);

Route::middleware('permission:'.$permisoVerPlantillas)->group(function () {
    Route::get('/plantillas', [PlantillaDocumentoController::class, 'index'])
        ->name('documentos.plantillas.index');
});

Route::middleware('permission:'.Permission::DocumentosPlantillaUpdate->value)->group(function () {
    Route::post('/plantillas/{plantillaId}/archivo', [PlantillaDocumentoController::class, 'subirArchivo'])
        ->whereNumber('plantillaId')
        ->name('documentos.plantillas.upload');

    Route::delete('/plantillas/{plantillaId}/archivo', [PlantillaDocumentoController::class, 'restaurarBase'])
        ->whereNumber('plantillaId')
        ->name('documentos.plantillas.restore');

    Route::get('/plantillas/{plantillaId}/descargar', [PlantillaDocumentoController::class, 'descargar'])
        ->whereNumber('plantillaId')
        ->name('documentos.plantillas.download');
});
