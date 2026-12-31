<?php

use App\Console\Commands\SendTestNotification;
use App\Events\Academico\EstadoAcademicoActualizado;
use App\Events\Auth\PermissionsUpdated;
use App\Events\Auth\SessionRevoked;
use App\Events\Comunicacion\TrabajoActualizado;
use App\Events\Usuarios\UsuarioActivado;
use App\Models\User;
use App\Notifications\GedureNotification;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Symfony\Component\Console\Command\Command;

test('lista todos los tipos de notificación y de evento broadcast', function () {
    $command = $this->artisan('notifications:test', ['--list' => true])
        ->assertExitCode(Command::SUCCESS);

    foreach (array_keys(SendTestNotification::notificationTypes()) as $type) {
        $command->expectsOutputToContain($type);
    }

    foreach (array_keys(SendTestNotification::eventTypes()) as $type) {
        $command->expectsOutputToContain($type);
    }
});

test('bloquea la ejecución fuera de local/testing sin --force y la permite con --force', function () {
    Notification::fake();
    $user = User::factory()->create(['email' => 'guard@example.test']);

    $this->app->detectEnvironment(fn () => 'production');

    $this->artisan('notifications:test', ['user' => $user->email])
        ->expectsOutputToContain('--force')
        ->assertExitCode(Command::FAILURE);

    Notification::assertNothingSent();

    $this->artisan('notifications:test', ['user' => $user->email, '--force' => true])
        ->assertExitCode(Command::SUCCESS);

    Notification::assertSentTimes(SendTestNotification::notificationTypes()['comunicado_publicado']($user)::class, 1);
});

test('rechaza un tipo desconocido con código inválido', function () {
    $this->artisan('notifications:test', ['--type' => 'no_existe'])
        ->expectsOutputToContain('Tipo desconocido')
        ->assertExitCode(Command::INVALID);
});

test('exige usuario en tipos personales y falla si no existe', function () {
    $this->artisan('notifications:test', ['--type' => 'comunicado_publicado'])
        ->expectsOutputToContain('Debes indicar el destinatario')
        ->assertExitCode(Command::INVALID);

    $this->artisan('notifications:test', ['user' => 'nadie@example.test'])
        ->expectsOutputToContain('No existe ningún usuario')
        ->assertExitCode(Command::FAILURE);
});

test('resuelve al destinatario por email, por username numérico sin chocar con id y por id', function () {
    Notification::fake();

    $usuarioA = User::factory()->create(['email' => 'a@example.test', 'username' => '123456']);
    $usuarioB = User::factory()->create(['email' => 'b@example.test', 'username' => (string) $usuarioA->id]);

    $this->artisan('notifications:test', ['user' => 'a@example.test'])
        ->assertExitCode(Command::SUCCESS);

    $this->artisan('notifications:test', ['user' => (string) $usuarioA->id])
        ->assertExitCode(Command::SUCCESS);

    $usuarioC = User::factory()->create(['email' => 'c@example.test', 'username' => '999888']);
    $this->artisan('notifications:test', ['user' => (string) $usuarioC->id])
        ->assertExitCode(Command::SUCCESS);

    $defaultClass = SendTestNotification::notificationTypes()['comunicado_publicado']($usuarioA)::class;
    Notification::assertSentToTimes($usuarioA, $defaultClass, 1);
    Notification::assertSentToTimes($usuarioB, $defaultClass, 1);
    Notification::assertSentToTimes($usuarioC, $defaultClass, 1);
});

test('envía cada notificación registrada y su type() coincide con la clave', function (string $type) {
    Notification::fake();
    $user = User::factory()->create();
    $expectedClass = SendTestNotification::notificationTypes()[$type]($user)::class;

    $this->artisan('notifications:test', ['user' => $user->email, '--type' => $type])
        ->assertExitCode(Command::SUCCESS);

    Notification::assertSentTo(
        $user,
        $expectedClass,
        fn (GedureNotification $notification) => $notification->type() === $type,
    );
})->with(array_keys(SendTestNotification::notificationTypes()));

test('despacha los eventos WebSocket broadcast puros', function () {
    Event::fake([
        PermissionsUpdated::class,
        SessionRevoked::class,
        TrabajoActualizado::class,
        EstadoAcademicoActualizado::class,
        UsuarioActivado::class,
    ]);

    $user = User::factory()->create();

    $this->artisan('notifications:test', ['user' => $user->username, '--type' => 'permissions_updated'])
        ->assertExitCode(Command::SUCCESS);
    $this->artisan('notifications:test', ['user' => $user->username, '--type' => 'session_revoked'])
        ->assertExitCode(Command::SUCCESS);
    $this->artisan('notifications:test', ['user' => $user->username, '--type' => 'trabajo_actualizado'])
        ->assertExitCode(Command::SUCCESS);
    $this->artisan('notifications:test', ['--type' => 'academico_estado'])
        ->assertExitCode(Command::SUCCESS);
    $this->artisan('notifications:test', ['--type' => 'usuario_activado'])
        ->assertExitCode(Command::SUCCESS);

    Event::assertDispatched(PermissionsUpdated::class, fn (PermissionsUpdated $e) => $e->user->is($user));
    Event::assertDispatched(SessionRevoked::class, fn (SessionRevoked $e) => $e->userId === $user->id && $e->all === true && $e->reason === 'closed');
    Event::assertDispatched(TrabajoActualizado::class, fn (TrabajoActualizado $e) => $e->userId === $user->id && $e->enCurso === false);
    Event::assertDispatched(EstadoAcademicoActualizado::class, fn (EstadoAcademicoActualizado $e) => $e->accion === 'lapso_abierto');
    Event::assertDispatched(UsuarioActivado::class, fn (UsuarioActivado $e) => $e->userId === 1);
});
