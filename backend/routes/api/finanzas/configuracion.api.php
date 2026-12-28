<?php

use App\Enums\Permission;
use App\Http\Controllers\Finanzas\ConfiguracionController;
use Illuminate\Support\Facades\Route;

/**
 * Configuración global financiera (docs/fases/fase-5-finanzas.md §6.1).
 * Se carga dentro de `auth.full` con prefijo `/finanzas` (routes/api.php).
 */
$permisoVerConfig = implode('|', [
    Permission::FinanzasConfiguracionUpdate->value,
    Permission::FinanzasDeudaShow->value,
    Permission::FinanzasTasaUpdate->value,
]);

Route::middleware('permission:'.$permisoVerConfig)
    ->get('/configuracion', [ConfiguracionController::class, 'show'])
    ->name('finanzas.configuracion.show');

Route::middleware('permission:'.Permission::FinanzasConfiguracionUpdate->value)
    ->put('/configuracion', [ConfiguracionController::class, 'update'])
    ->name('finanzas.configuracion.update');
