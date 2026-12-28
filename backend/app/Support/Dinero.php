<?php

namespace App\Support;

use App\Enums\Finanzas\Moneda;
use InvalidArgumentException;

/**
 * Aritmética monetaria exacta con enteros de 64 bits (sin `float` ni `bcmath`).
 *
 * - Montos expresados en centavos (`$45.50` = `4550`).
 * - Tasas de cambio escaladas por `10000` (`54.3215` Bs./USD = `543215`).
 * - Redondeo mitad hacia arriba mediante `intdiv`.
 */
final class Dinero
{
    public const REGEX_MONTO = '/^\d+(?:\.\d{1,2})?$/';

    public const REGEX_TASA = '/^\d+(?:\.\d{1,4})?$/';

    public const ESCALA_TASA = 10000;

    /** Convierte una cadena o entero decimal (máx. 2 decimales, >= 0) a centavos. */
    public static function desdeDecimal(string|int $valor): int
    {
        $texto = trim((string) $valor);

        if (preg_match(self::REGEX_MONTO, $texto) !== 1) {
            throw new InvalidArgumentException("Monto decimal inválido: {$texto}");
        }

        [$entero, $decimales] = array_pad(explode('.', $texto, 2), 2, '');
        $centavos = (int) $entero * 100 + (int) str_pad($decimales, 2, '0');

        return $centavos;
    }

    /** Formatea centavos como cadena decimal exacta de 2 decimales (ej. `"45.50"`). */
    public static function aDecimal(int $centavos): string
    {
        $signo = $centavos < 0 ? '-' : '';
        $absoluto = abs($centavos);
        $entero = intdiv($absoluto, 100);
        $decimales = $absoluto % 100;

        return sprintf('%s%d.%02d', $signo, $entero, $decimales);
    }

    /** Convierte una tasa decimal (máx. 4 decimales, > 0) a `tasa_x10000`. */
    public static function tasaDesdeDecimal(string|int $valor): int
    {
        $texto = trim((string) $valor);

        if (preg_match(self::REGEX_TASA, $texto) !== 1) {
            throw new InvalidArgumentException("Tasa decimal inválida: {$texto}");
        }

        [$entero, $decimales] = array_pad(explode('.', $texto, 2), 2, '');
        $tasa = (int) $entero * self::ESCALA_TASA + (int) str_pad($decimales, 4, '0');

        if ($tasa <= 0) {
            throw new InvalidArgumentException('La tasa de cambio debe ser mayor que cero.');
        }

        return $tasa;
    }

    /** Formatea `tasa_x10000` como cadena decimal exacta de 4 decimales (ej. `"54.3215"`). */
    public static function tasaADecimal(int $tasaX10000): string
    {
        if ($tasaX10000 <= 0) {
            throw new InvalidArgumentException('La tasa de cambio debe ser mayor que cero.');
        }

        $entero = intdiv($tasaX10000, self::ESCALA_TASA);
        $decimales = $tasaX10000 % self::ESCALA_TASA;

        return sprintf('%d.%04d', $entero, $decimales);
    }

    /** Convierte centavos de USD a centavos de VES con redondeo mitad hacia arriba. */
    public static function usdAVes(int $centavosUsd, int $tasaX10000): int
    {
        self::validarConversion($centavosUsd, $tasaX10000);

        return intdiv($centavosUsd * $tasaX10000 + intdiv(self::ESCALA_TASA, 2), self::ESCALA_TASA);
    }

    /** Convierte centavos de VES a centavos de USD con redondeo mitad hacia arriba. */
    public static function vesAUsd(int $centavosVes, int $tasaX10000): int
    {
        self::validarConversion($centavosVes, $tasaX10000);

        return intdiv($centavosVes * self::ESCALA_TASA + intdiv($tasaX10000, 2), $tasaX10000);
    }

    /** Convierte un monto en centavos entre dos monedas usando `tasa_x10000` cuando difieren. */
    public static function convertir(int $centavos, Moneda $desde, Moneda $hacia, ?int $tasaX10000): int
    {
        if ($centavos < 0) {
            throw new InvalidArgumentException('El monto no puede ser negativo.');
        }

        if ($desde === $hacia) {
            return $centavos;
        }

        if ($tasaX10000 === null || $tasaX10000 <= 0) {
            throw new InvalidArgumentException('Se requiere una tasa de cambio válida para convertir monedas.');
        }

        return $desde === Moneda::Usd
            ? self::usdAVes($centavos, $tasaX10000)
            : self::vesAUsd($centavos, $tasaX10000);
    }

    private static function validarConversion(int $centavos, int $tasaX10000): void
    {
        if ($centavos < 0) {
            throw new InvalidArgumentException('El monto no puede ser negativo.');
        }

        if ($tasaX10000 <= 0) {
            throw new InvalidArgumentException('La tasa de cambio debe ser mayor que cero.');
        }
    }
}
