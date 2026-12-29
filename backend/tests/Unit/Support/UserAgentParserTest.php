<?php

use App\Support\UserAgentParser;

test('parsea navegador, sistema operativo y tipo de dispositivo', function (string $ua, array $esperado) {
    expect(UserAgentParser::parse($ua))->toBe($esperado);
})->with([
    'Chrome Linux desktop' => [
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36',
        ['device' => 'desktop', 'browser' => 'Chrome 132', 'os' => 'Linux'],
    ],
    'Firefox Windows desktop' => [
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:134.0) Gecko/20100101 Firefox/134.0',
        ['device' => 'desktop', 'browser' => 'Firefox 134', 'os' => 'Windows'],
    ],
    'Edge Windows desktop' => [
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
        ['device' => 'desktop', 'browser' => 'Edge 131', 'os' => 'Windows'],
    ],
    'Opera macOS desktop' => [
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 OPR/116.0.0.0',
        ['device' => 'desktop', 'browser' => 'Opera 116', 'os' => 'macOS'],
    ],
    'Safari macOS desktop' => [
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
        ['device' => 'desktop', 'browser' => 'Safari 18', 'os' => 'macOS'],
    ],
    'Safari iPhone mobile' => [
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
        ['device' => 'mobile', 'browser' => 'Safari 18', 'os' => 'iOS 18'],
    ],
    'Chrome Android mobile' => [
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Mobile Safari/537.36',
        ['device' => 'mobile', 'browser' => 'Chrome 132', 'os' => 'Android 14'],
    ],
    'Samsung Internet Android mobile' => [
        'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36',
        ['device' => 'mobile', 'browser' => 'Samsung Internet 27', 'os' => 'Android 14'],
    ],
    'iPad tablet' => [
        'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        ['device' => 'tablet', 'browser' => 'Safari 18', 'os' => 'iOS 18'],
    ],
    'Android sin Mobile es tablet' => [
        'Mozilla/5.0 (Linux; Android 13; SM-T870) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
        ['device' => 'tablet', 'browser' => 'Chrome 130', 'os' => 'Android 13'],
    ],
    'User-Agent vacío' => [
        '',
        ['device' => 'desktop', 'browser' => UserAgentParser::UNKNOWN, 'os' => UserAgentParser::UNKNOWN],
    ],
    'User-Agent desconocido' => [
        'CustomBot/1.0',
        ['device' => 'desktop', 'browser' => UserAgentParser::UNKNOWN, 'os' => UserAgentParser::UNKNOWN],
    ],
]);

test('formatea etiquetas legibles según los datos reconocidos', function () {
    expect(UserAgentParser::label(['browser' => 'Chrome 132', 'os' => 'Linux']))->toBe('Chrome 132 en Linux')
        ->and(UserAgentParser::label(['browser' => 'Firefox 134', 'os' => UserAgentParser::UNKNOWN]))->toBe('Firefox 134')
        ->and(UserAgentParser::label(['browser' => UserAgentParser::UNKNOWN, 'os' => 'Windows']))->toBe('Sesión en Windows')
        ->and(UserAgentParser::label(['browser' => UserAgentParser::UNKNOWN, 'os' => UserAgentParser::UNKNOWN]))->toBe('Sesión web');
});
