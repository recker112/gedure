<?php

use App\Models\User;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

beforeEach(function () {
    $this->freezeSecond();
});

test('cache:prune-expired borra solo entradas y bloqueos caducados', function () {
    $now = now()->getTimestamp();

    DB::table('cache')->insert([
        ['key' => 'expirada', 'value' => 'a', 'expiration' => $now - 10],
        ['key' => 'en-el-limite', 'value' => 'b', 'expiration' => $now],
        ['key' => 'vigente', 'value' => 'c', 'expiration' => $now + 60],
    ]);

    DB::table('cache_locks')->insert([
        ['key' => 'lock-expirado', 'owner' => 'o1', 'expiration' => $now - 1],
        ['key' => 'lock-vigente', 'owner' => 'o2', 'expiration' => $now + 60],
    ]);

    $this->artisan('cache:prune-expired')
        ->expectsOutput('Entradas de caché caducadas borradas: 2 (bloqueos: 1)')
        ->assertSuccessful();

    expect(DB::table('cache')->pluck('key')->all())->toBe(['vigente'])
        ->and(DB::table('cache_locks')->pluck('key')->all())->toBe(['lock-vigente']);
});

test('notifications:prune-read borra solo las leídas antiguas y conserva las recientes o no leídas', function () {
    $user = User::factory()->create();

    $crear = fn (?DateTimeInterface $readAt) => DatabaseNotification::query()->create([
        'id' => (string) Str::uuid(),
        'type' => 'App\\Notifications\\TestNotification',
        'notifiable_type' => User::class,
        'notifiable_id' => $user->id,
        'data' => ['title' => 'Prueba'],
        'read_at' => $readAt,
        'created_at' => now()->subDays(220),
        'updated_at' => now()->subDays(220),
    ]);

    $leidaVieja = $crear(now()->subDays(181));
    $leidaEnLimite = $crear(now()->subDays(180));
    $leidaReciente = $crear(now()->subDays(30));
    $noLeidaVieja = $crear(null);

    $this->artisan('notifications:prune-read')
        ->expectsOutput('Notificaciones leídas borradas: 2')
        ->assertSuccessful();

    $restantes = DatabaseNotification::query()->pluck('id')->all();

    expect($restantes)->not->toContain($leidaVieja->id)
        ->and($restantes)->not->toContain($leidaEnLimite->id)
        ->and($restantes)->toContain($leidaReciente->id)
        ->and($restantes)->toContain($noLeidaVieja->id);
});

test('notifications:prune-read respeta la opción --days', function () {
    $user = User::factory()->create();

    $vieja = DatabaseNotification::query()->create([
        'id' => (string) Str::uuid(),
        'type' => 'App\\Notifications\\TestNotification',
        'notifiable_type' => User::class,
        'notifiable_id' => $user->id,
        'data' => ['title' => 'Prueba'],
        'read_at' => now()->subDays(15),
    ]);

    $reciente = DatabaseNotification::query()->create([
        'id' => (string) Str::uuid(),
        'type' => 'App\\Notifications\\TestNotification',
        'notifiable_type' => User::class,
        'notifiable_id' => $user->id,
        'data' => ['title' => 'Prueba'],
        'read_at' => now()->subDays(5),
    ]);

    $this->artisan('notifications:prune-read', ['--days' => 10])
        ->expectsOutput('Notificaciones leídas borradas: 1')
        ->assertSuccessful();

    expect(DatabaseNotification::query()->pluck('id')->all())->toBe([$reciente->id])
        ->and(DatabaseNotification::query()->find($vieja->id))->toBeNull();
});

test('la purga de caché y de notificaciones leídas está programada a diario', function () {
    $eventos = collect(app(Schedule::class)->events())
        ->mapWithKeys(fn ($e) => [$e->command => $e->expression]);

    expect($eventos->filter(fn ($expr, $cmd) => str_contains($cmd, 'cache:prune-expired'))->values()->all())->toBe(['0 0 * * *'])
        ->and($eventos->filter(fn ($expr, $cmd) => str_contains($cmd, 'notifications:prune-read'))->values()->all())->toBe(['0 0 * * *']);
});
