<?php

namespace App\Support;

/**
 * Sanitiza nombres de archivo para incluirlos en cabeceras HTTP
 * `Content-Disposition` (evita inyección de delimitadores o caracteres de control).
 */
final class NombreArchivoHttp
{
    public static function sanitizar(?string $nombre, string $fallback = 'archivo'): string
    {
        $limpio = str_replace('\\', '/', (string) $nombre);
        $limpio = basename($limpio);
        $limpio = preg_replace('/[\x00-\x1F\x7F]+/', '', $limpio) ?? '';
        $limpio = preg_replace('/["\';\\\\\/]+/', '_', $limpio) ?? '';
        $limpio = preg_replace('/\s+/', ' ', $limpio) ?? '';
        $limpio = preg_replace('/_+/', '_', $limpio) ?? '';
        $limpio = trim($limpio, ' ._');

        return $limpio !== '' ? $limpio : $fallback;
    }
}
