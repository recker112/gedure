<?php

use App\Support\AllowedOrigins;

test('AllowedOrigins::reverb permite "*" en local y testing y restringe en otros entornos', function () {
    expect(AllowedOrigins::reverb('local', null, 'https://gedure.test'))->toBe(['*'])
        ->and(AllowedOrigins::reverb('testing', 'app.example.com', 'https://gedure.test'))->toBe(['*'])
        ->and(AllowedOrigins::reverb('production', null, 'https://escuela.example.com:8443/panel'))->toBe(['escuela.example.com'])
        ->and(AllowedOrigins::reverb('production', 'uno.example.com, dos.example.com/ , ', 'https://escuela.example.com'))->toBe([
            'uno.example.com',
            'dos.example.com',
        ])
        ->and(AllowedOrigins::reverb('production', null, null))->toBe([]);
});

test('la configuración de Reverb mantiene rate limiting activo por defecto y "*" en testing', function () {
    expect(config('reverb.apps.apps.0.allowed_origins'))->toBe(['*'])
        ->and(config('reverb.apps.apps.0.rate_limiting'))->toBe([
            'enabled' => true,
            'max_attempts' => 60,
            'decay_seconds' => 60,
            'terminate_on_limit' => false,
        ]);
});

test('AllowedOrigins::cors permite "*" en local y testing y restringe al origen en otros entornos', function () {
    expect(AllowedOrigins::cors('local', null, 'https://gedure.test'))->toBe(['*'])
        ->and(AllowedOrigins::cors('testing', 'https://app.example.com', 'https://gedure.test'))->toBe(['*'])
        ->and(AllowedOrigins::cors('production', null, 'https://escuela.example.com/panel'))->toBe(['https://escuela.example.com'])
        ->and(AllowedOrigins::cors('production', null, 'https://escuela.example.com:8443/panel'))->toBe(['https://escuela.example.com:8443'])
        ->and(AllowedOrigins::cors('production', 'https://uno.example.com, https://dos.example.com/ , ', 'https://escuela.example.com'))->toBe([
            'https://uno.example.com',
            'https://dos.example.com',
        ])
        ->and(AllowedOrigins::cors('production', null, null))->toBe([])
        ->and(config('cors.allowed_origins'))->toBe(['*']);
});
