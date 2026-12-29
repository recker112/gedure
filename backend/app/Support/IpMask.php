<?php

namespace App\Support;

/**
 * Enmascara la IP que se muestra al usuario (sesiones activas): sin la mitad final.
 */
final class IpMask
{
    /**
     * IP con la mitad final oculta: IPv4 `190.73.xx.xx`; IPv6 con los dos
     * primeros grupos y el resto `xxxx` (`2001:db8:xxxx:xxxx:xxxx:xxxx:xxxx:xxxx`).
     * En BD se guarda completa. Sin IP o no válida, `null`.
     */
    public static function mask(?string $ip): ?string
    {
        if ($ip === null || ! filter_var($ip, FILTER_VALIDATE_IP)) {
            return null;
        }

        if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
            [$a, $b] = explode('.', $ip);

            return "$a.$b.xx.xx";
        }

        $grupos = str_split(bin2hex(inet_pton($ip)), 4);

        return (ltrim($grupos[0], '0') ?: '0').':'.(ltrim($grupos[1], '0') ?: '0').str_repeat(':xxxx', 6);
    }
}
