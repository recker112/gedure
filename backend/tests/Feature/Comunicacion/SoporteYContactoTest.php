<?php

use App\Enums\Comunicacion\CategoriaSoporte;
use App\Enums\Comunicacion\EstadoSoporte;
use App\Enums\Comunicacion\OrigenSoporte;
use App\Enums\QueueName;
use App\Enums\Role;
use App\Mail\Comunicacion\SoporteRespuestaMail;
use App\Models\Comunicacion\ReporteSoporte;
use App\Notifications\Comunicacion\SoporteCreadoNotification;
use App\Notifications\Comunicacion\SoporteRespondidoNotification;
use Illuminate\Mail\SendQueuedMailable;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\RateLimiter;

beforeEach(function () {
    RateLimiter::clear('contacto|127.0.0.1');
});

test('contacto público crea reporte SOP-YYYY-NNNN, notifica a soporte y aplica honeypot', function () {
    Notification::fake();

    $admin = usuarioCon(Role::Admin);
    $owner = usuarioCon(Role::Owner);
    $rep = usuarioCon(Role::Representante);

    // Honeypot relleno: descarta silenciosamente sin guardar ni notificar
    $this->postJson('/api/v1/publico/contacto', [
        'nombre_contacto' => 'Bot Spam',
        'email_contacto' => 'bot@spam.test',
        'asunto' => 'Oferta',
        'mensaje' => 'Compra ya',
        'website' => 'https://spam.example',
    ])->assertOk()->assertJsonPath('data', null);

    expect(ReporteSoporte::query()->count())->toBe(0);
    Notification::assertNothingSent();

    // Contacto legítimo
    $res = $this->postJson('/api/v1/publico/contacto', [
        'nombre_contacto' => 'María Pérez',
        'email_contacto' => 'maria@example.com',
        'telefono_contacto' => '0412-1234567',
        'asunto' => 'Información sobre inscripciones',
        'mensaje' => 'Quisiera conocer los requisitos de ingreso.',
        'website' => '',
    ])->assertCreated();

    $anio = now()->year;
    expect($res->json('data.codigo'))->toBe("SOP-{$anio}-0001");

    $reporte = ReporteSoporte::query()->firstOrFail();
    expect($reporte->origen)->toBe(OrigenSoporte::ContactoWeb)
        ->and($reporte->categoria)->toBe(CategoriaSoporte::Contacto)
        ->and($reporte->estado)->toBe(EstadoSoporte::Abierto);

    Notification::assertSentTo($admin, SoporteCreadoNotification::class);
    Notification::assertSentTo($owner, SoporteCreadoNotification::class);
    Notification::assertNotSentTo($rep, SoporteCreadoNotification::class);

    // Segundo consecutivo
    $res2 = $this->postJson('/api/v1/publico/contacto', [
        'nombre_contacto' => 'Luis Gómez',
        'email_contacto' => 'luis@example.com',
        'asunto' => 'Horarios',
        'mensaje' => '¿Cuál es el horario de atención?',
    ])->assertCreated();

    expect($res2->json('data.codigo'))->toBe("SOP-{$anio}-0002");
});

test('contacto público aplica throttle:contacto (5 por minuto por IP)', function () {
    Notification::fake();

    $payload = [
        'nombre_contacto' => 'Visitante',
        'email_contacto' => 'visitante@example.com',
        'asunto' => 'Consulta',
        'mensaje' => 'Mensaje válido.',
    ];

    for ($i = 0; $i < 5; $i++) {
        $this->postJson('/api/v1/publico/contacto', $payload)->assertCreated();
    }

    $this->postJson('/api/v1/publico/contacto', $payload)->assertStatus(429);
});

test('ayuda interna y bandeja administrativa de soporte permiten filtrar y responder por canal correcto', function () {
    Notification::fake();
    Queue::fake();

    $admin = usuarioCon(Role::Admin);
    $rep = usuarioCon(Role::Representante);
    $otroRep = usuarioCon(Role::Representante);

    // Contacto web para probar respuesta con correo
    $contactoRes = $this->postJson('/api/v1/publico/contacto', [
        'nombre_contacto' => 'Ana Torres',
        'email_contacto' => 'ana@example.com',
        'asunto' => 'Cupos disponibles',
        'mensaje' => '¿Hay cupos en 3er grado?',
    ])->assertCreated();
    $contacto = ReporteSoporte::query()->where('codigo', $contactoRes->json('data.codigo'))->firstOrFail();

    // Reporte interno desde /ayuda/reportes
    conToken(tokenDefinitivo($rep));
    $reporteRes = $this->postJson('/api/v1/ayuda/reportes', [
        'categoria' => CategoriaSoporte::Error->value,
        'asunto' => 'Error al descargar boleta',
        'mensaje' => 'La descarga muestra un aviso inesperado.',
        'ruta_origen' => '/gedure/mis-estudiantes/10?tab=boletas',
    ], [
        'User-Agent' => 'GedureTestBrowser/1.0',
    ])->assertCreated();

    $reporteId = $reporteRes->json('data.id');
    $reporte = ReporteSoporte::query()->findOrFail($reporteId);
    expect($reporte->origen)->toBe(OrigenSoporte::Panel)
        ->and($reporte->ruta_origen)->toBe('/gedure/mis-estudiantes/10?tab=boletas')
        ->and($reporte->user_agent)->toBe('GedureTestBrowser/1.0');

    Notification::assertSentTo($admin, SoporteCreadoNotification::class);

    // Historial propio: solo el autor ve sus reportes
    $this->getJson('/api/v1/ayuda/reportes')->assertOk()->assertJsonPath('meta.total', 1);
    conToken(tokenDefinitivo($otroRep));
    $this->getJson('/api/v1/ayuda/reportes')->assertOk()->assertJsonPath('meta.total', 0);

    // Representante no puede entrar a la bandeja administrativa
    $this->getJson('/api/v1/comunicacion/soporte')->assertForbidden();

    // Admin filtra y responde
    conToken(tokenDefinitivo($admin));
    $this->getJson('/api/v1/comunicacion/soporte?origen=panel')->assertOk()->assertJsonPath('meta.total', 1);
    $this->getJson('/api/v1/comunicacion/soporte?origen=contacto_web')->assertOk()->assertJsonPath('meta.total', 1);

    // Responder reporte interno envía SoporteRespondidoNotification y no envía correo
    $this->patchJson("/api/v1/comunicacion/soporte/{$reporteId}", [
        'estado' => EstadoSoporte::Resuelto->value,
        'respuesta' => 'Ya corregimos la boleta, puedes volver a intentar.',
        'enviar_correo' => true,
    ])->assertOk()
        ->assertJsonPath('data.estado', EstadoSoporte::Resuelto->value)
        ->assertJsonPath('data.atendido_por.id', $admin->id);

    Notification::assertSentTo($rep, SoporteRespondidoNotification::class);
    Queue::assertNotPushed(SendQueuedMailable::class);

    // Responder contacto web sin enviar_correo no encola correo
    $this->patchJson("/api/v1/comunicacion/soporte/{$contacto->id}", [
        'estado' => EstadoSoporte::EnProceso->value,
        'respuesta' => 'Borrador interno',
        'enviar_correo' => false,
    ])->assertOk();
    Queue::assertNotPushed(SendQueuedMailable::class);

    // Responder contacto web con enviar_correo=true encola SoporteRespuestaMail en cola emails
    $this->patchJson("/api/v1/comunicacion/soporte/{$contacto->id}", [
        'estado' => EstadoSoporte::Resuelto->value,
        'respuesta' => 'Sí, tenemos cupos disponibles en horario de la mañana.',
        'enviar_correo' => true,
    ])->assertOk();

    Queue::assertPushedOn(QueueName::Emails->value, SendQueuedMailable::class, fn ($j) => $j->mailable instanceof SoporteRespuestaMail);
});
