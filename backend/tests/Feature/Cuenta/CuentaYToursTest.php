<?php

use App\Enums\Role;
use App\Enums\TourStatus;
use App\Enums\Usuarios\Sexo;
use App\Enums\Usuarios\TipoActividad;
use App\Events\Auth\SessionRevoked;
use App\Jobs\Auth\TerminateUserConnections;
use App\Mail\Account\PasswordChangedMail;
use App\Mail\Account\VerificarCambioCorreoMail;
use App\Mail\Usuarios\CorreoCambiadoMail;
use App\Models\Auth\PersonalAccessToken;
use App\Models\Auth\SecurityCode;
use App\Models\User;
use App\Models\UserTour;
use Illuminate\Mail\SendQueuedMailable;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;

test('PUT /cuenta/tours hace upsert en bloque y respeta tope de 300; DELETE limpia todas', function () {
    $user = usuarioCon(Role::Representante);
    conToken(tokenDefinitivo($user));

    $r1 = $this->putJson('/api/v1/cuenta/tours', [
        'tours' => [
            ['key' => 'bienvenida.rep', 'version' => 1, 'status' => TourStatus::Completed->value],
            ['key' => 'finanzas.intro', 'version' => 1, 'status' => TourStatus::Dismissed->value],
        ],
    ])->assertOk();

    expect($r1->json('tours'))->toBe([
        'bienvenida.rep' => ['version' => 1, 'status' => 'completed'],
        'finanzas.intro' => ['version' => 1, 'status' => 'dismissed'],
    ]);

    // Upsert de versión sin duplicar filas
    $r2 = $this->putJson('/api/v1/cuenta/tours', [
        'tours' => [
            ['key' => 'finanzas.intro', 'version' => 2, 'status' => TourStatus::Completed->value],
        ],
    ])->assertOk();

    expect(UserTour::query()->where('user_id', $user->id)->count())->toBe(2)
        ->and($r2->json('tours')['finanzas.intro'])->toBe(['version' => 2, 'status' => 'completed']);

    // Rellenar hasta 300 y probar que la 301 devuelve 422
    $now = now();
    $extra = [];
    for ($i = 1; $i <= 298; $i++) {
        $extra[] = [
            'user_id' => $user->id,
            'tour_key' => "tour.demo.{$i}",
            'version' => 1,
            'status' => TourStatus::Completed->value,
            'created_at' => $now,
            'updated_at' => $now,
        ];
    }
    UserTour::query()->insert($extra);

    $this->putJson('/api/v1/cuenta/tours', [
        'tours' => [
            ['key' => 'tour.overflow', 'version' => 1, 'status' => TourStatus::Completed->value],
        ],
    ])->assertUnprocessable()->assertJsonValidationErrors(['tours']);

    // DELETE limpia todo
    $this->deleteJson('/api/v1/cuenta/tours')
        ->assertOk()
        ->assertJsonPath('tours', []);

    expect(UserTour::query()->where('user_id', $user->id)->count())->toBe(0);
});

test('GET/PUT /cuenta/perfil actualiza campos editables, ignora username/email y registra bitácora', function () {
    $user = usuarioCon(Role::Representante);
    $user->forceFill([
        'name' => 'Nombre Original',
        'username' => '12345678',
        'email' => 'original@example.com',
    ])->save();
    conToken(tokenDefinitivo($user));

    $this->getJson('/api/v1/cuenta/perfil')
        ->assertOk()
        ->assertJsonPath('data.username', '12345678')
        ->assertJsonPath('data.email', 'original@example.com');

    $this->putJson('/api/v1/cuenta/perfil', [
        'name' => 'Nombre Nuevo',
        'username' => '99999999',
        'email' => 'hack@example.com',
        'telefono' => '0414-5556677',
        'direccion' => 'Turmero, Edo. Aragua',
        'sexo' => Sexo::Femenino->value,
    ])->assertOk()
        ->assertJsonPath('data.name', 'Nombre Nuevo')
        ->assertJsonPath('data.username', '12345678')
        ->assertJsonPath('data.email', 'original@example.com')
        ->assertJsonPath('user.name', 'Nombre Nuevo');

    $user->refresh();
    expect($user->username)->toBe('12345678')
        ->and($user->email)->toBe('original@example.com')
        ->and($user->sexo)->toBe(Sexo::Femenino)
        ->and($user->actividades()->where('tipo', TipoActividad::DatosActualizados)->exists())->toBeTrue();
});

test('PUT /cuenta/password valida current_password, revoca las demás sesiones, encola correo y registra bitácora', function () {
    Event::fake([SessionRevoked::class]);
    Queue::fake();

    $user = usuarioCon(Role::Representante);
    $user->forceFill([
        'password' => 'ClaveActual123!',
    ])->save();
    $actual = tokenDefinitivo($user);
    $otra = tokenDefinitivo($user);
    $otraId = (int) explode('|', $otra)[0];

    conToken($actual);

    $this->putJson('/api/v1/cuenta/password', [
        'current_password' => 'Incorrecta123!',
        'password' => 'ClaveNueva123!',
        'password_confirmation' => 'ClaveNueva123!',
    ])->assertUnprocessable()->assertJsonValidationErrors(['current_password']);

    $this->putJson('/api/v1/cuenta/password', [
        'current_password' => 'ClaveActual123!',
        'password' => 'ClaveNueva123!',
        'password_confirmation' => 'ClaveNueva123!',
    ])->assertOk();

    $user->refresh();
    expect(Hash::check('ClaveNueva123!', $user->password))->toBeTrue()
        ->and($user->password_changed_at)->not->toBeNull()
        ->and($user->tokens()->count())->toBe(1)
        ->and($user->tokens()->whereKey($otraId)->exists())->toBeFalse()
        ->and($user->actividades()->where('tipo', TipoActividad::ContrasenaCambiada)->exists())->toBeTrue();

    Event::assertDispatched(SessionRevoked::class, fn ($e) => $e->all === false && $e->tokenIds === [$otraId] && $e->reason === 'password_changed');
    Queue::assertPushed(TerminateUserConnections::class, fn ($j) => $j->userId === $user->id);
    Queue::assertPushed(SendQueuedMailable::class, fn ($j) => $j->mailable instanceof PasswordChangedMail);
});

test('gestión de sesiones activas lista definitivas, protege la actual y revoca otras/ajenas', function () {
    Event::fake([SessionRevoked::class]);
    Queue::fake();

    $user = usuarioCon(Role::Representante);
    $otro = usuarioCon(Role::Representante);

    $actual = tokenDefinitivo($user);
    $actualId = (int) explode('|', $actual)[0];
    $otra1 = tokenDefinitivo($user);
    $otra1Id = (int) explode('|', $otra1)[0];
    $otra2 = tokenDefinitivo($user);
    $otra2Id = (int) explode('|', $otra2)[0];
    $ajena = tokenDefinitivo($otro);
    $ajenaId = (int) explode('|', $ajena)[0];

    conToken($actual);

    $lista = $this->getJson('/api/v1/cuenta/sesiones')->assertOk();
    expect($lista->json('data'))->toHaveCount(3);
    $actualEnLista = collect($lista->json('data'))->firstWhere('id', $actualId);
    expect($actualEnLista['actual'])->toBeTrue();

    // No puede cerrar sesión ajena (404) ni la actual (422)
    $this->deleteJson("/api/v1/cuenta/sesiones/{$ajenaId}")->assertNotFound();
    $this->deleteJson("/api/v1/cuenta/sesiones/{$actualId}")->assertUnprocessable();

    // Cerrar otra específica
    $this->deleteJson("/api/v1/cuenta/sesiones/{$otra1Id}")->assertOk();
    expect($user->tokens()->whereKey($otra1Id)->exists())->toBeFalse();
    Event::assertDispatched(SessionRevoked::class, fn ($e) => $e->tokenIds === [$otra1Id] && $e->reason === 'other');

    // Cerrar todas las demás
    $this->deleteJson('/api/v1/cuenta/sesiones')
        ->assertOk()
        ->assertJsonPath('data.cerradas', 1);

    expect($user->tokens()->pluck('id')->all())->toBe([$actualId]);
    Event::assertDispatched(SessionRevoked::class, fn ($e) => $e->tokenIds === [$otra2Id] && $e->reason === 'others');
});

test('el canje del 2FA guarda cliente e IP, ordena la sesión actual primero y ofusca la IP en /cuenta/sesiones', function () {
    Mail::fake();

    $user = usuarioCon(Role::Representante);

    // Token heredado sin ip_address ni user_agent, con actividad más reciente que la creación actual
    $heredado = tokenDefinitivo($user);
    $heredadoId = (int) explode('|', $heredado)[0];
    PersonalAccessToken::query()->whereKey($heredadoId)->update([
        'last_used_at' => now()->addMinute(),
    ]);

    $codigo = SecurityCode::factory()->for($user)->twoFactor()->create();
    $ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

    $login2fa = conToken(tokenTemporal($user))
        ->withServerVariables(['REMOTE_ADDR' => '190.73.120.45'])
        ->withHeader('User-Agent', $ua)
        ->postJson(route('auth.2fa'), ['otp' => $codigo->code])
        ->assertOk();

    $tokenActual = (string) $login2fa->json('apiKey');
    $actualId = (int) explode('|', $tokenActual)[0];

    $registro = PersonalAccessToken::query()->findOrFail($actualId);
    expect($registro->ip_address)->toBe('190.73.120.45')
        ->and($registro->user_agent)->toBe($ua);

    $respuesta = conToken($tokenActual)->getJson('/api/v1/cuenta/sesiones')->assertOk();
    $sesiones = $respuesta->json('data');

    expect($sesiones)->toHaveCount(2)
        ->and($sesiones[0])->toMatchArray([
            'id' => $actualId,
            'name' => 'Safari 18 en iOS 18',
            'device' => 'mobile',
            'browser' => 'Safari 18',
            'os' => 'iOS 18',
            'ip' => '190.73.xx.xx',
            'actual' => true,
        ])
        ->and($sesiones[0]['name'])->not->toBe('2fa')
        ->and($sesiones[0]['ip'])->not->toContain('120.45')
        ->and($sesiones[1])->toMatchArray([
            'id' => $heredadoId,
            'name' => 'Sesión web',
            'device' => null,
            'browser' => null,
            'os' => null,
            'ip' => null,
            'actual' => false,
        ]);
});

describe('cambio de correo propio', function () {
    test('rechaza contraseña incorrecta, correo igual al actual y correo ocupado (incluidas bajas)', function () {
        Mail::fake();

        $user = usuarioCon(Role::Representante);
        $user->forceFill(['email' => 'actual@example.com', 'password' => 'ClaveSegura123!'])->save();

        $baja = usuarioCon(Role::Representante);
        $baja->forceFill(['email' => 'baja@example.com'])->save();
        $baja->delete();

        conToken(tokenDefinitivo($user));

        $this->postJson('/api/v1/cuenta/email/solicitar', [
            'current_password' => 'Incorrecta123!',
            'email' => 'nuevo@example.com',
        ])->assertUnprocessable()->assertJsonValidationErrors(['current_password']);

        $this->postJson('/api/v1/cuenta/email/solicitar', [
            'current_password' => 'ClaveSegura123!',
            'email' => 'ACTUAL@example.com',
        ])->assertUnprocessable()->assertJsonValidationErrors(['email']);

        $this->postJson('/api/v1/cuenta/email/solicitar', [
            'current_password' => 'ClaveSegura123!',
            'email' => 'baja@example.com',
        ])->assertUnprocessable()->assertJsonValidationErrors(['email']);

        Mail::assertNothingQueued();
    });

    test('solicitar encola el código en high al correo nuevo y aplica cooldown', function () {
        Mail::fake();

        $user = usuarioCon(Role::Representante);
        $user->forceFill(['email' => 'actual@example.com', 'password' => 'ClaveSegura123!'])->save();
        conToken(tokenDefinitivo($user));

        $this->postJson('/api/v1/cuenta/email/solicitar', [
            'current_password' => 'ClaveSegura123!',
            'email' => '  Nuevo@Example.COM  ',
        ])->assertOk()
            ->assertJsonPath('data.email', 'nuevo@example.com')
            ->assertJsonPath('data.expires_in_minutes', SecurityCode::TTL_MINUTES);

        $codigo = SecurityCode::query()
            ->where('user_id', $user->id)
            ->where('type', SecurityCode::TYPE_EMAIL_CHANGE)
            ->sole();
        expect($codigo->target_email)->toBe('nuevo@example.com');

        Mail::assertQueued(VerificarCambioCorreoMail::class, fn (VerificarCambioCorreoMail $mail) => $mail->hasTo('nuevo@example.com')
            && str_contains($mail->render(), 'C.E.P. La Candelaria'));

        // Cooldown inmediato devuelve 429
        $this->postJson('/api/v1/cuenta/email/solicitar', [
            'current_password' => 'ClaveSegura123!',
            'email' => 'otro@example.com',
        ])->assertTooManyRequests();
    });

    test('solicitar encola el código en la cola high', function () {
        Queue::fake();

        $user = usuarioCon(Role::Representante);
        $user->forceFill(['email' => 'actual@example.com', 'password' => 'ClaveSegura123!'])->save();
        conToken(tokenDefinitivo($user));

        $this->postJson('/api/v1/cuenta/email/solicitar', [
            'current_password' => 'ClaveSegura123!',
            'email' => 'nuevo@example.com',
        ])->assertOk();

        Queue::assertPushedOn('high', SendQueuedMailable::class, fn ($job) => $job->mailable instanceof VerificarCambioCorreoMail);
    });

    test('confirmar valida intentos, actualiza el correo, revoca las demás sesiones, registra bitácora y avisa al correo anterior', function () {
        Mail::fake();
        Event::fake([SessionRevoked::class]);
        Queue::fake();

        $user = usuarioCon(Role::Representante);
        $user->forceFill([
            'email' => 'anterior@example.com',
            'email_verified_at' => null,
            'password' => 'ClaveSegura123!',
        ])->save();

        $actual = tokenDefinitivo($user);
        $otra = tokenDefinitivo($user);
        $otraId = (int) explode('|', $otra)[0];

        $codigo = SecurityCode::factory()->for($user)->create([
            'type' => SecurityCode::TYPE_EMAIL_CHANGE,
            'target_email' => 'nuevo@example.com',
            'expire_at' => now()->addMinutes(15),
        ]);

        conToken($actual);

        // 4 fallos devuelven inválido; el 5.º devuelve agotado
        for ($i = 1; $i <= 4; $i++) {
            $this->postJson('/api/v1/cuenta/email/confirmar', ['otp' => 'WRONG1'])
                ->assertUnprocessable()
                ->assertJsonPath('msg', 'Código de verificación inválido o expirado');
        }
        $this->postJson('/api/v1/cuenta/email/confirmar', ['otp' => 'WRONG1'])
            ->assertUnprocessable()
            ->assertJsonPath('msg', 'Has superado el número de intentos. Solicita un código nuevo');

        // Emitir un código nuevo y confirmar con éxito
        $nuevoCodigo = SecurityCode::factory()->for($user)->create([
            'type' => SecurityCode::TYPE_EMAIL_CHANGE,
            'target_email' => 'nuevo@example.com',
            'expire_at' => now()->addMinutes(15),
        ]);

        $this->postJson('/api/v1/cuenta/email/confirmar', ['otp' => strtolower((string) $nuevoCodigo->code)])
            ->assertOk()
            ->assertJsonPath('data.email', 'nuevo@example.com')
            ->assertJsonPath('user.email', 'nuevo@example.com');

        $user->refresh();
        expect($user->email)->toBe('nuevo@example.com')
            ->and($user->email_verified_at)->not->toBeNull()
            ->and($user->tokens()->count())->toBe(1)
            ->and($user->tokens()->whereKey($otraId)->exists())->toBeFalse()
            ->and($user->actividades()->where('tipo', TipoActividad::CorreoCambiado)->exists())->toBeTrue();

        Event::assertDispatched(SessionRevoked::class, fn ($e) => $e->all === false && $e->tokenIds === [$otraId] && $e->reason === 'email_changed');
        Queue::assertPushed(TerminateUserConnections::class, fn ($j) => $j->userId === $user->id);
        Mail::assertQueued(CorreoCambiadoMail::class, fn (CorreoCambiadoMail $mail) => $mail->hasTo('anterior@example.com')
            && $mail->propio === true
            && str_contains($mail->render(), '¿No fuiste tú?'));
    });

    test('confirmar devuelve 422 si otra cuenta tomó el correo tras solicitar el código', function () {
        Mail::fake();

        $user = usuarioCon(Role::Representante);
        $user->forceFill(['email' => 'mio@example.com', 'password' => 'ClaveSegura123!'])->save();

        $codigo = SecurityCode::factory()->for($user)->create([
            'type' => SecurityCode::TYPE_EMAIL_CHANGE,
            'target_email' => 'disputado@example.com',
            'expire_at' => now()->addMinutes(15),
        ]);

        $otro = User::factory()->create(['email' => 'disputado@example.com']);
        expect($otro->exists)->toBeTrue();

        conToken(tokenDefinitivo($user));

        $this->postJson('/api/v1/cuenta/email/confirmar', ['otp' => $codigo->code])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        expect($user->fresh()->email)->toBe('mio@example.com');
        Mail::assertNothingQueued();
    });
});
