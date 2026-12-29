<?php

use App\Support\NombreArchivoHttp;

test('sanitiza nombres de archivo para cabeceras Content-Disposition', function (?string $entrada, string $esperado) {
    expect(NombreArchivoHttp::sanitizar($entrada, 'comprobante'))->toBe($esperado);
})->with([
    'nombre normal' => ['pago_enero 2026.pdf', 'pago_enero 2026.pdf'],
    'ruta traversal unix' => ['../../etc/passwd', 'passwd'],
    'ruta traversal windows' => ['C:\\temp\\recibo.png', 'recibo.png'],
    'comillas y punto y coma' => ['recibo"; filename="evil.html', 'recibo_ filename=_evil.html'],
    'saltos de linea CRLF' => ["recibo\r\nX-Test: 1.pdf", 'reciboX-Test: 1.pdf'],
    'solo espacios y puntos' => ['  ...  ', 'comprobante'],
    'nulo' => [null, 'comprobante'],
    'vacio' => ['', 'comprobante'],
]);
