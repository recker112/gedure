<?php

use App\Support\IpMask;

test('enmascara direcciones IPv4 conservando los dos primeros octetos', function () {
    expect(IpMask::mask('190.73.120.45'))->toBe('190.73.xx.xx')
        ->and(IpMask::mask('10.0.1.99'))->toBe('10.0.xx.xx');
});

test('enmascara direcciones IPv6 completas y abreviadas', function () {
    expect(IpMask::mask('2001:0db8:85a3::8a2e:0370:7334'))->toBe('2001:db8:xxxx:xxxx:xxxx:xxxx:xxxx:xxxx')
        ->and(IpMask::mask('::1'))->toBe('0:0:xxxx:xxxx:xxxx:xxxx:xxxx:xxxx');
});

test('devuelve null ante valores vacíos o inválidos', function (?string $entrada) {
    expect(IpMask::mask($entrada))->toBeNull();
})->with([
    'null' => [null],
    'vacía' => [''],
    'inválida' => ['no-es-una-ip'],
]);
