<?php

use App\Enums\Finanzas\Moneda;
use App\Support\Dinero;

test('convierte decimales válidos a centavos y formatea de vuelta sin float', function (string|int $entrada, int $centavos, string $salida) {
    expect(Dinero::desdeDecimal($entrada))->toBe($centavos)
        ->and(Dinero::aDecimal($centavos))->toBe($salida);
})->with([
    ['0', 0, '0.00'],
    ['20', 2000, '20.00'],
    ['45.5', 4550, '45.50'],
    ['45.50', 4550, '45.50'],
    ['120.09', 12009, '120.09'],
    [15, 1500, '15.00'],
    ['  3.75  ', 375, '3.75'],
]);

test('formatea centavos negativos correctamente', function () {
    expect(Dinero::aDecimal(-250))->toBe('-2.50')
        ->and(Dinero::aDecimal(-5))->toBe('-0.05');
});

test('rechaza montos decimales inválidos', function (string $invalido) {
    expect(fn () => Dinero::desdeDecimal($invalido))->toThrow(InvalidArgumentException::class);
})->with(['', '-10', '10.123', 'abc', '10,50', '10.']);

test('convierte y formatea tasas de cambio con 4 decimales exactos', function (string|int $entrada, int $escalado, string $salida) {
    expect(Dinero::tasaDesdeDecimal($entrada))->toBe($escalado)
        ->and(Dinero::tasaADecimal($escalado))->toBe($salida);
})->with([
    ['54.3215', 543215, '54.3215'],
    ['54.3', 543000, '54.3000'],
    [60, 600000, '60.0000'],
    ['0.0001', 1, '0.0001'],
]);

test('rechaza tasas inválidas o cero', function (string $invalido) {
    expect(fn () => Dinero::tasaDesdeDecimal($invalido))->toThrow(InvalidArgumentException::class);
})->with(['0', '0.0000', '-1.5', '50.12345', '']);

test('convierte USD a VES y VES a USD con redondeo mitad hacia arriba', function () {
    // 100.00 USD * 54.3215 = 5432.15 VES
    expect(Dinero::usdAVes(10000, 543215))->toBe(543215);

    // 120.00 USD * 54.3215 = 6518.58 VES
    expect(Dinero::usdAVes(12000, 543215))->toBe(651858);

    // Redondeo exacto de 0.5 centavo: 1 centavo USD * 5000 (0.5000) -> 1 centavo VES
    expect(Dinero::usdAVes(1, 5000))->toBe(1);
    expect(Dinero::usdAVes(1, 4999))->toBe(0);

    // VES -> USD exacto
    expect(Dinero::vesAUsd(651858, 543215))->toBe(12000);
    expect(Dinero::convertir(2000, Moneda::Usd, Moneda::Usd, null))->toBe(2000);
    expect(Dinero::convertir(2000, Moneda::Usd, Moneda::Ves, 543215))->toBe(108643);
    expect(Dinero::convertir(108643, Moneda::Ves, Moneda::Usd, 543215))->toBe(2000);
});

test('rechaza conversiones con tasa nula o montos negativos', function () {
    expect(fn () => Dinero::convertir(100, Moneda::Usd, Moneda::Ves, null))->toThrow(InvalidArgumentException::class)
        ->and(fn () => Dinero::convertir(-1, Moneda::Usd, Moneda::Usd, null))->toThrow(InvalidArgumentException::class)
        ->and(fn () => Dinero::usdAVes(100, 0))->toThrow(InvalidArgumentException::class)
        ->and(fn () => Dinero::vesAUsd(-10, 500000))->toThrow(InvalidArgumentException::class);
});
