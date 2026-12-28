<?php

use App\Enums\QueueName;
use App\Enums\TourStatus;
use App\Models\User;
use App\Models\UserTour;
use App\Notifications\Finanzas\DeudaCreadaNotification;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Notifications\SendQueuedNotifications;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use NotificationChannels\WebPush\WebPushChannel;

function insertarNotificacion(User $user, string $titulo, ?DateTimeInterface $createdAt = null, ?DateTimeInterface $readAt = null): DatabaseNotification
{
    $momento = $createdAt ?? now();

    return DatabaseNotification::query()->create([
        'id' => (string) Str::uuid(),
        'type' => 'deuda_creada',
        'notifiable_type' => User::class,
        'notifiable_id' => $user->id,
        'data' => [
            'title' => $titulo,
            'body' => "Detalle {$titulo}",
            'url' => '/gedure/mis-finanzas',
            'data' => ['ref' => $titulo],
        ],
        'read_at' => $readAt,
        'created_at' => $momento,
        'updated_at' => $momento,
    ]);
}

test('GedureNotification usa cola events y canal de presencia del destinatario', function () {
    $user = User::factory()->create();
    $notificacion = new DeudaCreadaNotification(1, 'USD', '25.00', 'Mensualidad', 99);

    expect($notificacion->via($user))->toBe(['database', 'broadcast'])
        ->and($notificacion->viaQueues())->toBe([
            'database' => QueueName::Events->value,
            'broadcast' => QueueName::Events->value,
            WebPushChannel::class => QueueName::Events->value,
        ])
        ->and($notificacion->databaseType($user))->toBe('deuda_creada')
        ->and($notificacion->broadcastType())->toBe('deuda_creada');

    $mensaje = $notificacion->toBroadcast($user);
    expect($mensaje->queue)->toBe(QueueName::Events->value)
        ->and($notificacion->broadcastOn())->toEqual([new PresenceChannel('App.Models.User.'.$user->id)]);

    Queue::fake();
    $user->notify($notificacion);
    Queue::assertPushedOn(QueueName::Events->value, SendQueuedNotifications::class);
});

test('GET /notificaciones pagina con cursor sin duplicar al insertar nuevas notificaciones', function () {
    $user = User::factory()->create();
    $base = now()->subHours(2);

    for ($i = 1; $i <= 7; $i++) {
        insertarNotificacion($user, "N{$i}", $base->copy()->addMinutes($i));
    }

    conToken(tokenDefinitivo($user));

    $p1 = $this->getJson('/api/v1/notificaciones?per_page=5')->assertOk();
    $titulosP1 = collect($p1->json('data'))->pluck('title')->all();
    expect($titulosP1)->toBe(['N7', 'N6', 'N5', 'N4', 'N3'])
        ->and($p1->json('meta.has_more'))->toBeTrue()
        ->and($p1->json('meta.unread_count'))->toBe(7);

    // Inserta una notificación más nueva entre páginas; el cursor no debe repetir filas.
    insertarNotificacion($user, 'N8', now());

    $cursor = urlencode((string) $p1->json('meta.next_cursor'));
    $p2 = $this->getJson("/api/v1/notificaciones?per_page=5&cursor={$cursor}")->assertOk();
    $titulosP2 = collect($p2->json('data'))->pluck('title')->all();
    expect($titulosP2)->toBe(['N2', 'N1'])
        ->and($p2->json('meta.has_more'))->toBeFalse()
        ->and(array_intersect($titulosP1, $titulosP2))->toBe([]);
});

test('filtro solo_no_leidas, contador, marcar una (ajena 404) y marcar todas', function () {
    $user = User::factory()->create();
    $otro = User::factory()->create();

    $n1 = insertarNotificacion($user, 'No leída 1', now()->subMinutes(5));
    insertarNotificacion($user, 'No leída 2', now()->subMinutes(3));
    insertarNotificacion($user, 'Ya leída', now()->subMinutes(1), now());
    $ajena = insertarNotificacion($otro, 'Ajena', now());

    conToken(tokenDefinitivo($user));

    $this->getJson('/api/v1/notificaciones/no-leidas')
        ->assertOk()
        ->assertExactJson(['status' => 200, 'data' => ['unread_count' => 2]]);

    $solo = $this->getJson('/api/v1/notificaciones?solo_no_leidas=1')->assertOk();
    expect($solo->json('data'))->toHaveCount(2);

    $this->postJson("/api/v1/notificaciones/{$ajena->id}/leer")->assertNotFound();

    $this->postJson("/api/v1/notificaciones/{$n1->id}/leer")
        ->assertOk()
        ->assertJsonPath('meta.unread_count', 1);

    // Idempotente
    $this->postJson("/api/v1/notificaciones/{$n1->id}/leer")
        ->assertOk()
        ->assertJsonPath('meta.unread_count', 1);

    $this->postJson('/api/v1/notificaciones/leer-todas')
        ->assertOk()
        ->assertJsonPath('data.marcadas', 1)
        ->assertJsonPath('data.unread_count', 0);
});

test('relogin expone unread_notifications_count y mapa tours', function () {
    $user = User::factory()->create();
    insertarNotificacion($user, 'Uno');
    insertarNotificacion($user, 'Dos');
    UserTour::factory()->for($user)->create([
        'tour_key' => 'bienvenida_admin',
        'version' => 2,
        'status' => TourStatus::Completed,
    ]);

    conToken(tokenDefinitivo($user))
        ->postJson(route('auth.relogin'))
        ->assertOk()
        ->assertJsonPath('user.unread_notifications_count', 2)
        ->assertJsonPath('tours', [
            'bienvenida_admin' => ['version' => 2, 'status' => 'completed'],
        ]);
});
