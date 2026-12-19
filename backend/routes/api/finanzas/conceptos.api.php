<?php

use App\Enums\Permission;
use App\Http\Controllers\Finanzas\ConceptoCobroController;
use Illuminate\Support\Facades\Route;

/**
 * Conceptos de cobro y tarifas (docs/fases/fase-5-finanzas.md §6.1).
 * Se carga dentro de `auth.full` con prefijo `/finanzas` (routes/api.php).
 */
$permisoVerConceptos = implode('|', [
    Permission::FinanzasConceptoUpdate->value,
    Permission::FinanzasDeudaShow->value,
    Permission::FinanzasDeudaCreate->value,
]);

Route::middleware('permission:'.$permisoVerConceptos)
    ->get('/conceptos', [ConceptoCobroController::class, 'index'])
    ->name('finanzas.conceptos.index');

Route::middleware('permission:'.Permission::FinanzasConceptoUpdate->value)->group(function () {
    Route::post('/conceptos', [ConceptoCobroController::class, 'store'])->name('finanzas.conceptos.store');
    Route::put('/conceptos/{id}', [ConceptoCobroController::class, 'update'])
        ->whereNumber('id')
        ->name('finanzas.conceptos.update');
});
