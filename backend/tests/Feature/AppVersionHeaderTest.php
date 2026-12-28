<?php

use App\Http\Middleware\AddAppVersionHeader;
use App\Http\Middleware\PreventSpaCache;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

test('añade X-App-Version en respuestas de api/* (200, 401 y 404) cuando hay versión configurada', function () {
    config()->set('app.version', 'v5.1.0');

    Route::get('/api/__test/version-ok', fn () => ['ok' => true]);

    $this->getJson('/api/__test/version-ok')
        ->assertOk()
        ->assertHeader(AddAppVersionHeader::HEADER, 'v5.1.0');

    $this->postJson('/api/v1/auth/relogin')
        ->assertUnauthorized()
        ->assertHeader(AddAppVersionHeader::HEADER, 'v5.1.0');

    $this->getJson('/api/v1/ruta-que-no-existe')
        ->assertNotFound()
        ->assertHeader(AddAppVersionHeader::HEADER, 'v5.1.0');
});

test('no añade X-App-Version cuando app.version está vacío o nulo', function () {
    config()->set('app.version', null);
    $this->getJson('/api/v1/ruta-que-no-existe')
        ->assertNotFound()
        ->assertHeaderMissing(AddAppVersionHeader::HEADER);

    config()->set('app.version', '   ');
    $this->getJson('/api/v1/ruta-que-no-existe')
        ->assertNotFound()
        ->assertHeaderMissing(AddAppVersionHeader::HEADER);
});

test('no añade X-App-Version fuera de api/* aunque haya versión configurada', function () {
    config()->set('app.version', 'v5.1.0');

    $this->get('/up')
        ->assertOk()
        ->assertHeaderMissing(AddAppVersionHeader::HEADER);

    // La vista app.blade.php no existe en CI (se genera en el build del frontend)
    // y el catch-all `/{any?}` ya está registrado antes del test: probamos el
    // middleware directamente y verificamos que la ruta spa lo registra.
    $response = (new PreventSpaCache)->handle(
        Request::create('/gedure'),
        fn () => response('<html></html>'),
    );

    expect($response->headers->has(AddAppVersionHeader::HEADER))->toBeFalse();

    $cacheControl = (string) $response->headers->get('Cache-Control');
    expect($cacheControl)
        ->toContain('no-store')
        ->toContain('no-cache')
        ->toContain('must-revalidate');

    $spaRoute = Route::getRoutes()->getByName('spa');
    expect($spaRoute)->not->toBeNull()
        ->and($spaRoute->gatherMiddleware())->toContain(PreventSpaCache::class);
});

test('un chunk inexistente en /assets/ responde 404 real', function () {
    $this->get('/assets/chunk-inexistente-abc123.js')->assertNotFound();
});

test('CORS expone la cabecera X-App-Version', function () {
    expect(config('cors.exposed_headers'))->toContain(AddAppVersionHeader::HEADER);
});
