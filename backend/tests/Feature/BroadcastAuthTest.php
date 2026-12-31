<?php

use App\Enums\Permission;
use App\Enums\Role;
use App\Events\Auth\PermissionsUpdated;
use App\Events\Auth\SessionRevoked;
use App\Models\User;
use Illuminate\Broadcasting\BroadcastManager;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;

/**
 * Autorización de canales (POST /api/broadcasting/auth con Bearer, ver
 * bootstrap/app.php). Va detrás de `auth.full` y exige canales de presencia
 * (`presence-*`), rechazando explícitamente la variante `private-`.
 */
beforeEach(function () {
    config([
        'broadcasting.default' => 'reverb',
        'broadcasting.connections.reverb.key' => 'test-key',
        'broadcasting.connections.reverb.secret' => 'test-secret',
        'broadcasting.connections.reverb.app_id' => 'test-app',
        'broadcasting.connections.reverb.options.host' => 'localhost',
    ]);

    app(BroadcastManager::class)->forgetDrivers();
    require base_path('routes/channels.php');
    Event::fake([PermissionsUpdated::class, SessionRevoked::class]);
    Queue::fake();
});

function autorizarCanal(string $canal)
{
    return test()->postJson('/api/broadcasting/auth', [
        'socket_id' => '1234.5678',
        'channel_name' => $canal,
    ]);
}

test('el token definitivo autoriza su propio canal de presencia con una firma válida', function () {
    $user = User::factory()->create();

    conToken(tokenDefinitivo($user));

    $canal = "presence-App.Models.User.{$user->id}";
    $respuesta = autorizarCanal($canal)->assertOk();

    $channelData = $respuesta->json('channel_data');
    expect(json_decode($channelData, true))->toBe([
        'user_id' => (string) $user->id,
        'user_info' => ['id' => $user->id],
    ]);

    $firma = hash_hmac('sha256', "1234.5678:{$canal}:{$channelData}", 'test-secret');
    expect($respuesta->json('auth'))->toBe("test-key:{$firma}");
});

test('se rechaza la variante privada del canal personal', function () {
    $user = User::factory()->create();

    conToken(tokenDefinitivo($user));

    autorizarCanal("private-App.Models.User.{$user->id}")
        ->assertForbidden()
        ->assertExactJson(['status' => 403, 'msg' => 'No tienes permiso para realizar esta acción']);
});

test('el token definitivo no autoriza el canal de otro usuario', function () {
    $user = User::factory()->create();
    $otro = User::factory()->create();

    conToken(tokenDefinitivo($user));

    autorizarCanal("presence-App.Models.User.{$otro->id}")
        ->assertForbidden()
        ->assertExactJson(['status' => 403, 'msg' => 'No tienes permiso para realizar esta acción']);
});

test('el canal presence-academico.estado autoriza usuarios con permiso u owner y rechaza private- o sin permiso', function () {
    $sinPermiso = usuarioCon(Role::Representante);
    conToken(tokenDefinitivo($sinPermiso));
    autorizarCanal('presence-academico.estado')->assertForbidden();

    $conPermiso = User::factory()->create();
    $conPermiso->givePermissionTo(Permission::NotasNotaUpdate);
    conToken(tokenDefinitivo($conPermiso));
    autorizarCanal('presence-academico.estado')->assertOk();
    autorizarCanal('private-academico.estado')->assertForbidden();

    $owner = usuarioCon(Role::Owner);
    conToken(tokenDefinitivo($owner));
    autorizarCanal('presence-academico.estado')->assertOk();
});

test('el canal presence-usuarios.estado autoriza usuarios con permiso u owner y rechaza private-, suspendidos o sin permiso', function () {
    $sinPermiso = usuarioCon(Role::Representante);
    conToken(tokenDefinitivo($sinPermiso));
    autorizarCanal('presence-usuarios.estado')->assertForbidden();

    $conPermiso = User::factory()->create();
    $conPermiso->givePermissionTo(Permission::UsuariosUsuarioShow);
    conToken(tokenDefinitivo($conPermiso));
    autorizarCanal('presence-usuarios.estado')->assertOk();
    autorizarCanal('private-usuarios.estado')->assertForbidden();

    $suspendido = User::factory()->suspendido()->create();
    $suspendido->givePermissionTo(Permission::UsuariosUsuarioShow);
    conToken(tokenDefinitivo($suspendido));
    autorizarCanal('presence-usuarios.estado')->assertForbidden();

    $owner = usuarioCon(Role::Owner);
    conToken(tokenDefinitivo($owner));
    autorizarCanal('presence-usuarios.estado')->assertOk();
});

test('el token temporal del 2FA no autoriza canales', function () {
    $user = User::factory()->create();

    conToken(tokenTemporal($user));

    autorizarCanal("presence-App.Models.User.{$user->id}")
        ->assertForbidden()
        ->assertExactJson(['status' => 403, 'msg' => 'Completa la verificación en dos pasos para continuar']);
});

test('sin token la autorización responde 401', function () {
    $user = User::factory()->create();

    autorizarCanal("presence-App.Models.User.{$user->id}")->assertUnauthorized();
});

test('un token cerrado con logout ya no autoriza el canal', function () {
    $user = User::factory()->create();
    $token = tokenDefinitivo($user);

    conToken($token)->postJson(route('auth.logout'))->assertOk();

    conToken($token);
    autorizarCanal("presence-App.Models.User.{$user->id}")->assertUnauthorized();
});
