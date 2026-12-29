<?php

namespace App\Support;

/**
 * Orígenes permitidos para Reverb y CORS. Funciones estáticas puras, sin
 * contenedor ni helpers, para poder llamarlas desde `config/reverb.php` y
 * `config/cors.php` (que se cachean y se evalúan antes de que exista la app).
 *
 * - `local` y `testing`: `['*']` (SPA en otro origen en desarrollo, también
 *   por IP de LAN desde el móvil).
 * - El resto: la lista de `$lista` (separada por comas, sin espacios ni
 *   vacíos) y, si está vacía o sin definir, el origen/host de `APP_URL`.
 *
 * Reverb compara solo el host (`Str::is` sobre `parse_url($origin, PHP_URL_HOST)`).
 * CORS compara el origen completo (`esquema://host[:puerto]`).
 */
final class AllowedOrigins
{
    /** Entornos en los que se permite cualquier origen. */
    private const ABIERTOS = ['local', 'testing'];

    /**
     * @return list<string>
     */
    public static function reverb(?string $entorno, ?string $lista, ?string $appUrl): array
    {
        if (in_array($entorno, self::ABIERTOS, true)) {
            return ['*'];
        }

        $hosts = self::separar($lista);

        if ($hosts === []) {
            $host = $appUrl === null ? null : parse_url(trim($appUrl), PHP_URL_HOST);
            $hosts = is_string($host) && $host !== '' ? [$host] : [];
        }

        return $hosts;
    }

    /**
     * @return list<string>
     */
    public static function cors(?string $entorno, ?string $lista, ?string $appUrl): array
    {
        if (in_array($entorno, self::ABIERTOS, true)) {
            return ['*'];
        }

        $origenes = self::separar($lista);

        if ($origenes === [] && $appUrl !== null) {
            $partes = parse_url(trim($appUrl));
            $scheme = $partes['scheme'] ?? null;
            $host = $partes['host'] ?? null;
            $port = $partes['port'] ?? null;

            if (is_string($scheme) && $scheme !== '' && is_string($host) && $host !== '') {
                $origenes = ["{$scheme}://{$host}".($port !== null ? ":{$port}" : '')];
            }
        }

        return $origenes;
    }

    /**
     * @return list<string>
     */
    private static function separar(?string $lista): array
    {
        if ($lista === null) {
            return [];
        }

        return array_values(array_filter(
            array_map(fn (string $item) => rtrim(trim($item), '/'), explode(',', $lista)),
            fn (string $item) => $item !== '',
        ));
    }
}
