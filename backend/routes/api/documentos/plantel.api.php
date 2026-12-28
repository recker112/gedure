<?php

use App\Enums\Permission;
use App\Http\Controllers\Documentos\PlantelController;
use Illuminate\Support\Facades\Route;

/**
 * Configuración institucional del plantel y escudo
 * (docs/fases/fase-4-documentos.md §7.1).
 * Se carga dentro de `auth.full` con prefijo `/documentos` (routes/api.php).
 */
$permisoVerPlantel = implode('|', [
    Permission::DocumentosPlantelUpdate->value,
    Permission::DocumentosBoletaShow->value,
    Permission::DocumentosOficialShow->value,
]);

Route::middleware('permission:'.$permisoVerPlantel)->group(function () {
    Route::get('/plantel', [PlantelController::class, 'show'])->name('documentos.plantel.show');
    Route::get('/plantel/escudo', [PlantelController::class, 'verEscudo'])->name('documentos.plantel.escudo.show');
});

Route::middleware('permission:'.Permission::DocumentosPlantelUpdate->value)->group(function () {
    Route::put('/plantel', [PlantelController::class, 'update'])->name('documentos.plantel.update');
    Route::post('/plantel/escudo', [PlantelController::class, 'subirEscudo'])->name('documentos.plantel.escudo.upload');
    Route::delete('/plantel/escudo', [PlantelController::class, 'restaurarEscudo'])->name('documentos.plantel.escudo.destroy');
});
