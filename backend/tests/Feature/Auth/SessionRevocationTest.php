<?php

use App\Enums\QueueName;
use App\Enums\Role;
use App\Events\Auth\SessionRevoked;
use App\Jobs\Auth\TerminateUserConnections;
use App\Models\User;
use App\Services\Auth\PasswordChange;
use App\Services\Usuarios\EstadoCuentaService;
use App\Services\Usuarios\UsuarioService;
use Illuminate\Broadcasting\Broadcasters\PusherBroadcaster;
use Illuminate\Broadcasting\BroadcastManager;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Pusher\Pusher;

beforeEach(function () {
    Mail::fake();
});

test('suspender, dar de baja y cerrar sesiones despachan SessionRevoked y TerminateUserConnections', function () {
    $actor = usuarioCon(Role::Owner);
    $objetivo = User::factory()->create();
    $token = tokenDefinitivo($objetivo);
    $tokenId = (int) explode('|', $token)[0];

    Event::fake([SessionRevoked::class]);
    Queue::fake();

    app(EstadoCuentaService::class)->cerrarSesiones($objetivo, $actor);

    Event::assertDispatched(SessionRevoked::class, function (SessionRevoked $e) use ($objetivo, $tokenId) {
        return $e->userId === $objetivo->id
            && $e->tokenIds === [$tokenId]
            && $e->all === true
            && $e->reason === 'closed'
            && $e->afterCommit === true
            && $e->broadcastAs() === 'session.revoked'
            && $e->broadcastOn() == [new PresenceChannel('App.Models.User.'.$objetivo->id)];
    });

    Queue::assertPushedOn(QueueName::Events->value, TerminateUserConnections::class, function (TerminateUserConnections $job) use ($objetivo) {
        return $job->userId === $objetivo->id
            && $job->afterCommit === true
            && $job->delay !== null;
    });
});

test('suspender y dar de baja emiten las razones correctas', function () {
    $actor = usuarioCon(Role::Owner);
    $a = User::factory()->create();
    tokenDefinitivo($a);
    $b = User::factory()->create();
    tokenDefinitivo($b);

    Event::fake([SessionRevoked::class]);
    Queue::fake();

    app(EstadoCuentaService::class)->suspender($a, $actor, 'Incumplimiento');
    app(EstadoCuentaService::class)->baja($b, $actor);

    Event::assertDispatched(SessionRevoked::class, fn (SessionRevoked $e) => $e->userId === $a->id && $e->reason === 'suspended' && $e->all === true);
    Event::assertDispatched(SessionRevoked::class, fn (SessionRevoked $e) => $e->userId === $b->id && $e->reason === 'offboarded' && $e->all === true);
});

test('cambiar correo, logout y cambio/reset de contraseña despachan revocación', function () {
    $actor = usuarioCon(Role::Owner);
    $user = User::factory()->create();
    $t1 = tokenDefinitivo($user);
    $t2 = tokenDefinitivo($user);
    $id1 = (int) explode('|', $t1)[0];
    $id2 = (int) explode('|', $t2)[0];

    Event::fake([SessionRevoked::class]);
    Queue::fake();

    app(PasswordChange::class)->changed($user, 'NuevaClaveSegura1!', $id1);
    Event::assertDispatched(SessionRevoked::class, fn (SessionRevoked $e) => $e->userId === $user->id
        && $e->tokenIds === [$id2]
        && $e->all === false
        && $e->reason === 'password_changed');

    conToken($t1)->postJson(route('auth.logout'))->assertOk();
    Event::assertDispatched(SessionRevoked::class, fn (SessionRevoked $e) => $e->userId === $user->id
        && $e->tokenIds === [$id1]
        && $e->all === false
        && $e->reason === 'logout');

    $t3 = tokenDefinitivo($user);
    $id3 = (int) explode('|', $t3)[0];
    app(UsuarioService::class)->actualizar($user->fresh(), $actor, ['email' => 'nuevo-correo@example.com']);
    Event::assertDispatched(SessionRevoked::class, fn (SessionRevoked $e) => $e->userId === $user->id
        && $e->tokenIds === [$id3]
        && $e->all === true
        && $e->reason === 'email_changed');

    $t4 = tokenDefinitivo($user);
    $id4 = (int) explode('|', $t4)[0];
    app(PasswordChange::class)->changed($user->fresh(), 'OtraClaveSegura2!');
    Event::assertDispatched(SessionRevoked::class, fn (SessionRevoked $e) => $e->userId === $user->id
        && $e->tokenIds === [$id4]
        && $e->all === true
        && $e->reason === 'password_reset');
});

test('TerminateUserConnections invoca terminateUserConnections en el driver Pusher/Reverb', function () {
    $pusher = Mockery::mock(Pusher::class);
    $pusher->shouldReceive('terminateUserConnections')->once()->with('42');

    $broadcaster = Mockery::mock(PusherBroadcaster::class);
    $broadcaster->shouldReceive('getPusher')->once()->andReturn($pusher);

    $manager = Mockery::mock(BroadcastManager::class);
    $manager->shouldReceive('connection')->once()->andReturn($broadcaster);

    app()->instance(BroadcastManager::class, $manager);
    Broadcast::swap($manager);

    (new TerminateUserConnections(42))->handle();
});
