<?php

namespace App\Support;

/**
 * Orígenes permitidos de Reverb. Función estática pura, sin contenedor ni
 * helpers, para poder llamarla desde `config/reverb.php` (que se cachea y se
 * evalúa antes de que exista la aplicación).
 *
 * - `local` y `testing`: `['*']` (SPA en otro origen en desarrollo, también
 *   por IP de LAN desde el móvil).
 * - El resto: la lista de `$lista` (separada por comas, sin espacios ni
 *   vacíos) y, si está vacía o sin definir, el host de `APP_URL`.
 *
 * Reverb compara solo el host (`Str::is` sobre `parse_url($origin, PHP_URL_HOST)`).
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
