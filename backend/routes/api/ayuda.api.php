<?php

use App\Http\Controllers\Comunicacion\AyudaReporteController;
use Illuminate\Support\Facades\Route;

Route::get('/reportes', [AyudaReporteController::class, 'index'])->name('ayuda.reportes.index');
Route::post('/reportes', [AyudaReporteController::class, 'store'])->name('ayuda.reportes.store');
