<?php

use App\Support\ReferenciaBancaria;

test('normaliza espacios, separadores y ceros a la izquierda en referencias numéricas', function (string $entrada, string $esperado) {
    expect(ReferenciaBancaria::normalizar($entrada))->toBe($esperado);
})->with([
    [' 0000123456 ', '123456'],
    ['0012-3456.78', '12345678'],
    ['00000', '0'],
    ['   ---   ', ''],
    ['ref-00abc-99', 'REF00ABC99'],
    ['283745859', '283745859'],
]);

test('evalúa coincidencia exacta priorizando sobre sufijo', function () {
    expect(ReferenciaBancaria::coincide('0000283745859', '2837-458-59'))->toBe('exacta')
        ->and(ReferenciaBancaria::coincideExacta('0000123', '123'))->toBeTrue()
        ->and(ReferenciaBancaria::coincideExacta('', ''))->toBeFalse();
});

test('evalúa coincidencia por sufijo respetando mínimo de 4 dígitos', function () {
    expect(ReferenciaBancaria::coincide('01020099123456', '123456', 6))->toBe('sufijo')
        ->and(ReferenciaBancaria::coincide('01020099123456', '123456', 0))->toBeNull()
        ->and(ReferenciaBancaria::coincidePorSufijo('123456', '999456', 3))->toBeFalse()
        ->and(ReferenciaBancaria::coincidePorSufijo('12345', '9912345', 6))->toBeFalse()
        ->and(ReferenciaBancaria::coincidePorSufijo('0000123456', '88123456', 6))->toBeTrue();
});
