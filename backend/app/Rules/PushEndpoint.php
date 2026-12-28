<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Valida que el endpoint Web Push pertenezca a un servicio push permitido
 * (anti-SSRF contra la red interna o puertos arbitrarios).
 *
 * `allows()` se reutiliza en `User::routeNotificationForWebPush()` como
 * defensa en profundidad frente a filas antiguas.
 */
class PushEndpoint implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! self::allows($value)) {
            $fail('validation.push_endpoint')->translate();
        }
    }

    public static function allows(string $url): bool
    {
        if (filter_var($url, FILTER_VALIDATE_URL) === false) {
            return false;
        }

        $parts = parse_url($url);

        if (! is_array($parts) || strtolower($parts['scheme'] ?? '') !== 'https') {
            return false;
        }

        if (isset($parts['user']) || isset($parts['pass'])) {
            return false;
        }

        if (isset($parts['port']) && $parts['port'] !== 443) {
            return false;
        }

        $host = strtolower($parts['host'] ?? '');

        if (filter_var($host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME) === false) {
            return false;
        }

        return self::hostAllowed($host);
    }

    private static function hostAllowed(string $host): bool
    {
        foreach ((array) config('webpush.allowed_hosts', []) as $pattern) {
            $pattern = strtolower((string) $pattern);

            if (str_starts_with($pattern, '*.')) {
                $suffix = substr($pattern, 1);

                if (strlen($host) > strlen($suffix) && str_ends_with($host, $suffix)) {
                    return true;
                }
            } elseif ($host === $pattern) {
                return true;
            }
        }

        return false;
    }
}
