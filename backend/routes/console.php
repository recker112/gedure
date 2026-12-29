<?php

use App\Models\Auth\SecurityCode;
use App\Models\Documentos\DocumentoEmitido;
use App\Models\Usuarios\Activacion;
use App\Models\Usuarios\Importacion;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Tokens de Sanctum inactivos más allá de su ventana o caducados (tope absoluto
// o expires_at, incluido el temporal del 2FA sin canjear). Cubre lo que hacía
// `sanctum:prune-expired`. Lo ejecuta el contenedor `schedule` (schedule:work).
Schedule::command('auth:prune-idle-tokens')->daily();

// Entradas y bloqueos caducados de la caché en base de datos (CACHE_STORE=database).
Schedule::command('cache:prune-expired')->daily();

// Notificaciones leídas con más de 180 días (las no leídas nunca se purgan).
Schedule::command('notifications:prune-read')->daily();

// Códigos de seguridad (2FA y restablecimiento) usados o caducados, activaciones
// usadas o caducadas, importaciones (>30 días) y documentos oficiales emitidos
// (>90 días) junto con sus archivos privados.
Schedule::command('model:prune', ['--model' => [
    SecurityCode::class,
    Activacion::class,
    Importacion::class,
    DocumentoEmitido::class,
]])->daily();

// Sincronización automática de la tasa oficial del BCV (lunes a viernes,
// 09:00 y 17:30 en la zona horaria escolar).
$schoolTz = (string) config('app.school_timezone', 'America/Caracas');
Schedule::command('finanzas:sincronizar-bcv')->weekdays()->dailyAt('09:00')->timezone($schoolTz)->withoutOverlapping();
Schedule::command('finanzas:sincronizar-bcv')->weekdays()->dailyAt('17:30')->timezone($schoolTz)->withoutOverlapping();

// Generación automática mensual de deudas (idempotente; se recupera al día
// siguiente si el servidor estuvo caído el día configurado).
Schedule::command('finanzas:generar-mensualidades')->dailyAt('06:00')->timezone($schoolTz)->withoutOverlapping();
