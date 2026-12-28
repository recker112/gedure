<?php

use App\Http\Controllers\Auth\WebpushController;
use Illuminate\Support\Facades\Route;

/**
 * Web Push. Cargado dentro del grupo `auth.full` de routes/api.php (prefijo `api/v1/webpush`).
 * `throttle:webpush`: 20 peticiones/minuto por usuario autenticado (AppServiceProvider).
 */
Route::middleware('throttle:webpush')->group(function () {
    Route::post('/subscribe', [WebpushController::class, 'subscribe']);
    Route::post('/unsubscribe', [WebpushController::class, 'unsubscribe']);
});
