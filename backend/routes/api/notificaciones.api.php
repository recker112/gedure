<?php

use App\Http\Controllers\NotificacionController;
use Illuminate\Support\Facades\Route;

Route::get('/', [NotificacionController::class, 'index'])->name('notificaciones.index');
Route::get('/no-leidas', [NotificacionController::class, 'noLeidas'])->name('notificaciones.no_leidas');
Route::post('/leer-todas', [NotificacionController::class, 'leerTodas'])->name('notificaciones.leer_todas');
Route::post('/{notificacion}/leer', [NotificacionController::class, 'leer'])->name('notificaciones.leer');
