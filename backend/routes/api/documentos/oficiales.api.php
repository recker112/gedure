<?php

use App\Enums\Permission;
use App\Http\Controllers\Documentos\DocumentoOficialController;
use Illuminate\Support\Facades\Route;

/**
 * Documentos oficiales `.docx` del MPPE y constancias
 * (docs/fases/fase-4-documentos.md §7.4).
 * Se carga dentro de `auth.full` con prefijo `/documentos` (routes/api.php).
 */
$permisoVerOficiales = implode('|', [
    Permission::DocumentosOficialShow->value,
    Permission::DocumentosOficialGenerar->value,
]);

Route::middleware('permission:'.$permisoVerOficiales)->group(function () {
    Route::get('/oficiales', [DocumentoOficialController::class, 'index'])
        ->name('documentos.oficiales.index');

    Route::get('/oficiales/{documentoId}', [DocumentoOficialController::class, 'show'])
        ->whereNumber('documentoId')
        ->name('documentos.oficiales.show');

    Route::get('/oficiales/{documentoId}/descargar', [DocumentoOficialController::class, 'descargar'])
        ->whereNumber('documentoId')
        ->name('documentos.oficiales.download');
});

Route::middleware('permission:'.Permission::DocumentosOficialGenerar->value)->group(function () {
    Route::post('/oficiales/resumen-final', [DocumentoOficialController::class, 'emitirResumenFinal'])
        ->name('documentos.oficiales.resumen-final');

    Route::post('/oficiales/notas-certificadas', [DocumentoOficialController::class, 'emitirNotasCertificadas'])
        ->name('documentos.oficiales.notas-certificadas');

    Route::post('/oficiales/constancia-estudios', [DocumentoOficialController::class, 'emitirConstanciaEstudios'])
        ->name('documentos.oficiales.constancia-estudios');
});
