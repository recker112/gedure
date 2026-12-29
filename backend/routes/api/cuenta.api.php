<?php

use App\Http\Controllers\Cuenta\CuentaController;
use App\Http\Controllers\Cuenta\TourController;
use Illuminate\Support\Facades\Route;

// Perfil, contraseña, cambio de correo y sesiones propias.
Route::get('/perfil', [CuentaController::class, 'perfil'])->name('cuenta.perfil.show');
Route::put('/perfil', [CuentaController::class, 'actualizarPerfil'])->name('cuenta.perfil.update');
Route::put('/password', [CuentaController::class, 'actualizarPassword'])->name('cuenta.password.update');
Route::post('/email/solicitar', [CuentaController::class, 'solicitarCambioEmail'])
    ->middleware('throttle:cuenta.email.solicitar')
    ->name('cuenta.email.solicitar');
Route::post('/email/confirmar', [CuentaController::class, 'confirmarCambioEmail'])
    ->middleware('throttle:cuenta.email.confirmar')
    ->name('cuenta.email.confirmar');
Route::get('/sesiones', [CuentaController::class, 'sesiones'])->name('cuenta.sesiones.index');
Route::delete('/sesiones/{token}', [CuentaController::class, 'cerrarSesion'])
    ->whereNumber('token')
    ->name('cuenta.sesiones.destroy');
Route::delete('/sesiones', [CuentaController::class, 'cerrarOtrasSesiones'])->name('cuenta.sesiones.destroy-others');

// Guías interactivas (tours) vistas por el usuario.
Route::put('/tours', [TourController::class, 'upsert'])->name('cuenta.tours.upsert');
Route::delete('/tours', [TourController::class, 'destroy'])->name('cuenta.tours.destroy');

// Preferencias de notificaciones del usuario.
Route::get('/notificaciones', [CuentaController::class, 'notificacionesPreferencias'])->name('cuenta.notificaciones.show');
Route::put('/notificaciones', [CuentaController::class, 'actualizarNotificacionesPreferencias'])->name('cuenta.notificaciones.update');
