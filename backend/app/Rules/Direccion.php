<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Dirección de domicilio legible: entre 10 y 255 caracteres, al menos dos
 * palabras con letras (calle, sector o referencia) y solo caracteres habituales
 * de dirección (letras, dígitos, espacios y puntuación común).
 */
class Direccion implements ValidationRule
{
    public const MIN_CARACTERES = 10;

    public const MAX_CARACTERES = 255;

    /** Solo letras, números, espacios y puntuación habitual de direcciones. */
    private const PATRON_CARACTERES = '/^[\p{L}\p{N}\s.,#\-\/°ºª()\':]+$/u';

    /** Limpia bordes y colapsa espacios repetidos o saltos de línea. */
    public static function normalizar(mixed $valor): mixed
    {
        if (! is_string($valor)) {
            return $valor;
        }

        $limpio = trim((string) preg_replace('/\s+/u', ' ', $valor));

        return $limpio === '' ? null : $limpio;
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            $fail('validation.direccion')->translate(['min' => self::MIN_CARACTERES]);

            return;
        }

        $texto = trim((string) preg_replace('/\s+/u', ' ', $value));
        $largo = mb_strlen($texto);
        $palabras = preg_split('/\s+/u', $texto, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $letras = preg_match_all('/\p{L}/u', $texto);

        if (
            $largo < self::MIN_CARACTERES
            || $largo > self::MAX_CARACTERES
            || count($palabras) < 2
            || $letras < 3
            || preg_match(self::PATRON_CARACTERES, $texto) !== 1
        ) {
            $fail('validation.direccion')->translate(['min' => self::MIN_CARACTERES]);
        }
    }
}
