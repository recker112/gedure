<?php

namespace App\Support;

/**
 * Normalización y emparejamiento puro de referencias bancarias
 * (docs/fases/fase-6-pagos.md §2.3 y §4.3).
 */
final class ReferenciaBancaria
{
    /**
     * Convierte a mayúsculas, elimina separadores no alfanuméricos y, si la
     * referencia resultante es puramente numérica, retira ceros a la izquierda.
     */
    public static function normalizar(string $referencia): string
    {
        $limpia = preg_replace('/[^A-Z0-9]/', '', strtoupper(trim($referencia))) ?? '';

        if ($limpia === '') {
            return '';
        }

        if (ctype_digit($limpia)) {
            $sinCeros = ltrim($limpia, '0');

            return $sinCeros === '' ? '0' : $sinCeros;
        }

        return $limpia;
    }

    public static function coincideExacta(string $a, string $b): bool
    {
        $na = self::normalizar($a);
        $nb = self::normalizar($b);

        return $na !== '' && $na === $nb;
    }

    public static function coincidePorSufijo(string $a, string $b, int $digitos): bool
    {
        if ($digitos < 4) {
            return false;
        }

        $na = self::normalizar($a);
        $nb = self::normalizar($b);

        if (strlen($na) < $digitos || strlen($nb) < $digitos) {
            return false;
        }

        return substr($na, -$digitos) === substr($nb, -$digitos);
    }

    /**
     * Evalúa primero coincidencia exacta y, si no hay coincidencia y
     * `$digitosSufijo > 0`, evalúa los últimos `$digitosSufijo` caracteres.
     *
     * @return 'exacta'|'sufijo'|null
     */
    public static function coincide(string $a, string $b, int $digitosSufijo = 6): ?string
    {
        if (self::coincideExacta($a, $b)) {
            return 'exacta';
        }

        if ($digitosSufijo > 0 && self::coincidePorSufijo($a, $b, $digitosSufijo)) {
            return 'sufijo';
        }

        return null;
    }
}
