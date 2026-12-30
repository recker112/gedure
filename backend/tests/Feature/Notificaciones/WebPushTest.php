<?php

use App\Enums\QueueName;
use App\Models\Auth\PersonalAccessToken;
use App\Models\Auth\PushSubscription;
use App\Models\User;
use App\Notifications\GedureNotification;
use App\Providers\WebPushServiceProvider;
use App\Rules\PushEndpoint;
use GuzzleHttp\Client;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Route;
use Minishlink\WebPush\ContentEncoding;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

const WEBPUSH_ENDPOINT = 'https://fcm.googleapis.com/fcm/send/token-demo-123';

function crearNotificacionDemo(bool $conPush = true): GedureNotification
{
    return new class($conPush) extends GedureNotification
    {
        public function __construct(private bool $conPush) {}

        public function type(): string
        {
            return 'boleta_publicada';
        }

        protected function title(object $notifiable): string
        {
            return 'Boleta disponible';
        }

        protected function body(object $notifiable): string
        {
            return 'Ya puedes descargar tu boleta.';
        }

        protected function data(object $notifiable): array
        {
            return ['secreto_dominio' => 'V-12345678', 'saldo_usd' => 999];
        }

        protected function url(object $notifiable): ?string
        {
            return '/gedure/mis-estudiantes/5?tab=boletas';
        }

        protected function webPush(): bool
        {
            return $this->conPush;
        }
    };
}

function payloadSuscripcion(string $endpoint = WEBPUSH_ENDPOINT): array
{
    return [
        'endpoint' => $endpoint,
        'keys' => [
            'p256dh' => 'p256dh-clave-demo',
            'auth' => 'auth-token-demo',
        ],
        'contentEncoding' => 'aes128gcm',
    ];
}

describe('PushEndpoint (anti-SSRF)', function () {
    test('permite hosts push oficiales y bloquea esquemas, puertos, credenciales o dominios ajenos', function (string $url, bool $permitido) {
        expect(PushEndpoint::allows($url))->toBe($permitido);
    })->with([
        'fcm' => ['https://fcm.googleapis.com/fcm/send/abc', true],
        'mozilla exacto' => ['https://updates.push.services.mozilla.com/wpush/v2/abc', true],
        'mozilla subdominio' => ['https://node1.push.services.mozilla.com/wpush/v2/abc', true],
        'wns' => ['https://wns2-db3p.notify.windows.com/w/?token=abc', true],
        'apple exacto' => ['https://web.push.apple.com/Qdemo', true],
        'apple subdominio' => ['https://a.push.apple.com/Qdemo', true],
        'http inseguro' => ['http://fcm.googleapis.com/fcm/send/abc', false],
        'puerto distinto' => ['https://fcm.googleapis.com:8443/fcm/send/abc', false],
        'con credenciales' => ['https://user:pass@fcm.googleapis.com/fcm/send/abc', false],
        'servicio interno' => ['https://reverb/apps/gedure/events', false],
        'sufijo engañoso' => ['https://evilfcm.googleapis.com/fcm/send/abc', false],
        'dominio engañoso' => ['https://fcm.googleapis.com.evil.test/fcm/send/abc', false],
        'apple engañoso' => ['https://evilpush.apple.com/Qdemo', false],
        'apple desnudo' => ['https://push.apple.com/Qdemo', false],
        'puerto 443 explícito' => ['https://fcm.googleapis.com:443/fcm/send/abc', true],
    ]);
});

describe('endpoints /api/v1/webpush', function () {
    test('suscribe, liga al token actual, reasigna en navegador compartido y desuscribe', function () {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $tokenA = tokenDefinitivo($userA);
        $tokenB = tokenDefinitivo($userB);

        conToken($tokenA)
            ->postJson('/api/v1/webpush/subscribe', payloadSuscripcion())
            ->assertOk()
            ->assertJsonPath('status', 200);

        $sub = PushSubscription::query()->where('endpoint', WEBPUSH_ENDPOINT)->firstOrFail();
        expect($sub->subscribable_id)->toBe($userA->id)
            ->and($sub->personal_access_token_id)->toBe((int) explode('|', $tokenA)[0])
            ->and($sub->content_encoding)->toBe(ContentEncoding::aes128gcm);

        // Reasignación del mismo endpoint a otra cuenta en navegador compartido
        conToken($tokenB)
            ->postJson('/api/v1/webpush/subscribe', payloadSuscripcion())
            ->assertOk();

        $sub = PushSubscription::query()->where('endpoint', WEBPUSH_ENDPOINT)->firstOrFail();
        expect($sub->subscribable_id)->toBe($userB->id)
            ->and($sub->personal_access_token_id)->toBe((int) explode('|', $tokenB)[0])
            ->and(PushSubscription::query()->count())->toBe(1);

        // Desuscribir borra la suscripción y repetir es idempotente
        conToken($tokenB)
            ->postJson('/api/v1/webpush/unsubscribe', ['endpoint' => WEBPUSH_ENDPOINT])
            ->assertOk();
        expect(PushSubscription::query()->count())->toBe(0);

        conToken($tokenB)
            ->postJson('/api/v1/webpush/unsubscribe', ['endpoint' => WEBPUSH_ENDPOINT])
            ->assertOk();
    });

    test('rechaza endpoints prohibidos con 422', function () {
        $user = User::factory()->create();

        conToken(tokenDefinitivo($user))
            ->postJson('/api/v1/webpush/subscribe', payloadSuscripcion('http://reverb:8080/internal'))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['endpoint']);

        expect(PushSubscription::query()->count())->toBe(0);
    });

    test('poda las suscripciones más antiguas al superar MAX_PER_USER', function () {
        $user = User::factory()->create();
        $token = tokenDefinitivo($user);

        for ($i = 1; $i <= PushSubscription::MAX_PER_USER + 2; $i++) {
            $endpoint = "https://fcm.googleapis.com/fcm/send/device-{$i}";
            conToken($token)
                ->postJson('/api/v1/webpush/subscribe', payloadSuscripcion($endpoint))
                ->assertOk();

            PushSubscription::query()
                ->where('endpoint', $endpoint)
                ->update(['updated_at' => now()->addSeconds($i)]);
        }

        $endpoints = $user->pushSubscriptions()->orderBy('endpoint')->pluck('endpoint')->all();

        expect($endpoints)->toHaveCount(PushSubscription::MAX_PER_USER)
            ->and($endpoints)->not->toContain('https://fcm.googleapis.com/fcm/send/device-1')
            ->and($endpoints)->not->toContain('https://fcm.googleapis.com/fcm/send/device-2')
            ->and($endpoints)->toContain('https://fcm.googleapis.com/fcm/send/device-12');
    });

    test('borra en cascada al revocar el token y routeNotificationForWebPush filtra sesiones inválidas', function () {
        $user = User::factory()->create();

        $tokenActivo = tokenDefinitivo($user);
        $tokenTemporal = tokenTemporal($user);
        $tokenExpirado = $user->createToken('expirado', [], now()->subHour())->plainTextToken;
        $tokenInactivo = $user->createToken('inactivo', [])->plainTextToken;
        PersonalAccessToken::query()->whereKey((int) explode('|', $tokenInactivo)[0])
            ->update(['last_used_at' => now()->subDays(30)]);

        $crear = function (string $endpoint, string $tokenPlain) use ($user) {
            return $user->pushSubscriptions()->create([
                'personal_access_token_id' => (int) explode('|', $tokenPlain)[0],
                'endpoint' => $endpoint,
                'public_key' => 'p256dh',
                'auth_token' => 'auth',
                'content_encoding' => 'aes128gcm',
            ]);
        };

        $subValida = $crear('https://fcm.googleapis.com/fcm/send/valida', $tokenActivo);
        $crear('https://fcm.googleapis.com/fcm/send/temporal', $tokenTemporal);
        $crear('https://fcm.googleapis.com/fcm/send/expirado', $tokenExpirado);
        $crear('https://fcm.googleapis.com/fcm/send/inactivo', $tokenInactivo);
        $crear('https://evil.test/fcm/send/ssrf', $tokenActivo);

        $destinos = $user->routeNotificationForWebPush();
        expect($destinos->pluck('id')->all())->toBe([$subValida->id]);

        // Cuenta suspendida no recibe push
        $user->forceFill(['suspended_at' => now()])->save();
        expect($user->routeNotificationForWebPush())->toBeEmpty();

        // Al borrar el token, se eliminan en cascada sus suscripciones
        PersonalAccessToken::query()->whereKey((int) explode('|', $tokenActivo)[0])->delete();
        expect(PushSubscription::query()->whereKey($subValida->id)->exists())->toBeFalse();
    });
});

describe('sesión y entrega con GedureNotification', function () {
    test('expone webpush_server en relogin solo cuando hay sesión definitiva y claves VAPID', function () {
        $user = User::factory()->create();

        // Sin claves VAPID
        Config::set('webpush.vapid.public_key', null);
        Config::set('webpush.vapid.private_key', null);
        conToken(tokenDefinitivo($user))
            ->postJson(route('auth.relogin'))
            ->assertOk()
            ->assertJsonPath('webpush_server', null);

        // Con claves VAPID pero token temporal
        Config::set('webpush.vapid.public_key', 'PUBLIC-KEY-DEMO');
        Config::set('webpush.vapid.private_key', 'PRIVATE-KEY-DEMO');
        conToken(tokenTemporal($user))
            ->postJson(route('auth.relogin'))
            ->assertOk()
            ->assertJsonPath('webpush_server', null);

        // Con claves VAPID y token definitivo
        conToken(tokenDefinitivo($user))
            ->postJson(route('auth.relogin'))
            ->assertOk()
            ->assertJsonPath('webpush_server', 'PUBLIC-KEY-DEMO');
    });

    test('GedureNotification activa WebPushChannel en cola events con payload mínimo y respeta preferencias', function () {
        $user = User::factory()->create();
        $notif = crearNotificacionDemo(true);
        $notif->id = '00000000-0000-0000-0000-000000000099';

        // Sin VAPID no añade WebPushChannel
        Config::set('webpush.vapid.public_key', null);
        Config::set('webpush.vapid.private_key', null);
        expect($notif->via($user))->toBe(['database', 'broadcast']);

        // Con VAPID sí añade WebPushChannel y lo enruta a cola events
        Config::set('webpush.vapid.public_key', 'PUBLIC-KEY-DEMO');
        Config::set('webpush.vapid.private_key', 'PRIVATE-KEY-DEMO');
        expect($notif->via($user))->toBe(['database', 'broadcast', WebPushChannel::class])
            ->and($notif->viaQueues()[WebPushChannel::class])->toBe(QueueName::Events->value);

        // Si webPush() es false, lo omite
        expect(crearNotificacionDemo(false)->via($user))->toBe(['database', 'broadcast']);

        // Si el usuario desactivó ese tipo en sus preferencias, silencia todos los canales
        $user->forceFill(['notification_preferences' => ['boleta_publicada' => false]])->save();
        expect($notif->via($user))->toBe([]);

        // Payload mínimo sin fuga de data() de dominio
        $mensaje = $notif->toWebPush($user, $notif);
        expect($mensaje)->toBeInstanceOf(WebPushMessage::class);
        $array = $mensaje->toArray();

        expect($array['title'])->toBe('Boleta disponible')
            ->and($array['body'])->toBe('Ya puedes descargar tu boleta.')
            ->and($array['icon'])->toBe('/icon-192.png')
            ->and($array['badge'])->toBe('/badge-96.png')
            ->and($array['tag'])->toBe('boleta_publicada')
            ->and($array['data'])->toBe([
                'id' => '00000000-0000-0000-0000-000000000099',
                'type' => 'boleta_publicada',
                'url' => '/gedure/mis-estudiantes/5?tab=boletas',
            ])
            ->and($mensaje->getOptions())->toBe(['TTL' => 86400])
            ->and(json_encode($array))->not->toContain('secreto_dominio')
            ->and(json_encode($array))->not->toContain('saldo_usd');
    });

    test('WebPushServiceProvider instancia Guzzle Client con timeouts y sin redirecciones', function () {
        $provider = new WebPushServiceProvider($this->app);
        $method = new ReflectionMethod($provider, 'webPushClient');
        $options = ['timeout' => 5, 'connect_timeout' => 3, 'allow_redirects' => false];

        /** @var Client $client */
        $client = $method->invoke($provider, $options);

        expect($client)->toBeInstanceOf(Client::class)
            ->and($client->getConfig('timeout'))->toBe(5)
            ->and($client->getConfig('connect_timeout'))->toBe(3)
            ->and($client->getConfig('allow_redirects'))->toBeFalse();
    });
});

describe('catch-all de la SPA', function () {
    test('excluye gedure-sw.js, site.webmanifest, .well-known y llms.txt del catch-all', function () {
        $spaRoute = Route::getRoutes()->getByName('spa');
        $pattern = $spaRoute->wheres['any'];

        expect(preg_match('#^'.$pattern.'$#', 'gedure-sw.js'))->toBe(0)
            ->and(preg_match('#^'.$pattern.'$#', 'site.webmanifest'))->toBe(0)
            ->and(preg_match('#^'.$pattern.'$#', '.well-known'))->toBe(0)
            ->and(preg_match('#^'.$pattern.'$#', '.well-known/ard.json'))->toBe(0)
            ->and(preg_match('#^'.$pattern.'$#', '.well-known/security.txt'))->toBe(0)
            ->and(preg_match('#^'.$pattern.'$#', 'llms.txt'))->toBe(0)
            ->and(preg_match('#^'.$pattern.'$#', 'gedure/preseleccion'))->toBe(1);
    });

    test('responde 404 real en rutas inexistentes de .well-known', function () {
        $this->get('/.well-known/ard.json')->assertNotFound();
    });

    test('public/llms.txt existe con el encabezado institucional', function () {
        $path = public_path('llms.txt');

        expect($path)->toBeFile()
            ->and(file_get_contents($path))->toStartWith('# Complejo Educativo Privado APEP');
    });
});
