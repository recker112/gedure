<?php

namespace App\Support;

/**
 * Parser mínimo del user agent para la lista de sesiones: navegador (con
 * versión mayor), sistema operativo y tipo de dispositivo. No pretende ser
 * exhaustivo: lo que no reconoce sale como `Desconocido` (y `desktop`).
 */
class UserAgentParser
{
    public const UNKNOWN = 'Desconocido';

    /**
     * Navegador, SO y dispositivo (`desktop`, `mobile` o `tablet`) de un user agent.
     *
     * @return array{device: 'desktop'|'mobile'|'tablet', browser: string, os: string}
     */
    public static function parse(?string $ua): array
    {
        $ua = (string) $ua;

        return [
            'device' => self::device($ua),
            'browser' => self::browser($ua),
            'os' => self::os($ua),
        ];
    }

    /**
     * Etiqueta legible para mostrar en la lista de sesiones (nunca "2fa").
     *
     * @param  array{device?: string, browser: string, os: string}  $client
     */
    public static function label(array $client): string
    {
        $hasBrowser = $client['browser'] !== self::UNKNOWN;
        $hasOs = $client['os'] !== self::UNKNOWN;

        if ($hasBrowser && $hasOs) {
            return "{$client['browser']} en {$client['os']}";
        }

        if ($hasBrowser) {
            return $client['browser'];
        }

        if ($hasOs) {
            return "Sesión en {$client['os']}";
        }

        return 'Sesión web';
    }

    /** @return 'desktop'|'mobile'|'tablet' */
    private static function device(string $ua): string
    {
        if (preg_match('/iPad|Tablet/i', $ua)) {
            return 'tablet';
        }

        // Android sin "Mobile" es una tableta
        if (stripos($ua, 'Android') !== false) {
            return stripos($ua, 'Mobile') !== false ? 'mobile' : 'tablet';
        }

        if (preg_match('/iPhone|iPod|Mobile/i', $ua)) {
            return 'mobile';
        }

        return 'desktop';
    }

    /** El orden importa: Edge, Opera y Samsung dicen ser Chrome, y Chrome dice ser Safari. */
    private static function browser(string $ua): string
    {
        $candidatos = [
            'Edge' => '/(?:Edg|EdgA|EdgiOS|Edge)\/(\d+)/',
            'Opera' => '/(?:OPR|Opera)\/(\d+)/',
            'Samsung Internet' => '/SamsungBrowser\/(\d+)/',
            'Firefox' => '/(?:Firefox|FxiOS)\/(\d+)/',
            'Chrome' => '/(?:Chrome|CriOS)\/(\d+)/',
            'Safari' => '/Version\/(\d+)[^ ]* (?:Mobile\/\S+ )?Safari\//',
        ];

        foreach ($candidatos as $nombre => $patron) {
            if (preg_match($patron, $ua, $m)) {
                return "{$nombre} {$m[1]}";
            }
        }

        return self::UNKNOWN;
    }

    /** iOS antes que macOS ("like Mac OS X") y Android antes que Linux. */
    private static function os(string $ua): string
    {
        if (preg_match('/(?:iPhone|iPad|iPod).*? OS (\d+)/', $ua, $m)) {
            return "iOS {$m[1]}";
        }

        if (preg_match('/Android (\d+)/', $ua, $m)) {
            return "Android {$m[1]}";
        }

        if (stripos($ua, 'Android') !== false) {
            return 'Android';
        }

        // Windows 10 y 11 llevan los dos "Windows NT 10.0": no se distinguen
        if (stripos($ua, 'Windows') !== false) {
            return 'Windows';
        }

        if (stripos($ua, 'Mac OS X') !== false || stripos($ua, 'Macintosh') !== false) {
            return 'macOS';
        }

        if (stripos($ua, 'CrOS') !== false) {
            return 'ChromeOS';
        }

        if (stripos($ua, 'Linux') !== false || stripos($ua, 'X11') !== false) {
            return 'Linux';
        }

        return self::UNKNOWN;
    }
}
