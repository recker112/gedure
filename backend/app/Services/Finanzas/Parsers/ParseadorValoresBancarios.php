<?php

namespace App\Services\Finanzas\Parsers;

use App\Support\Dinero;
use Carbon\CarbonImmutable;
use Carbon\Exceptions\InvalidFormatException;
use DateTimeInterface;

/**
 * Conversión tolerante de cabeceras, fechas y montos en VES provenientes de
 * estados de cuenta (sin aritmética de punto flotante para dinero).
 */
final class ParseadorValoresBancarios
{
    public static function normalizarCabecera(string $texto): string
    {
        $limpio = mb_strtolower(trim($texto), 'UTF-8');
        $limpio = strtr($limpio, [
            'á' => 'a', 'à' => 'a', 'ä' => 'a', 'â' => 'a',
            'é' => 'e', 'è' => 'e', 'ë' => 'e', 'ê' => 'e',
            'í' => 'i', 'ì' => 'i', 'ï' => 'i', 'î' => 'i',
            'ó' => 'o', 'ò' => 'o', 'ö' => 'o', 'ô' => 'o',
            'ú' => 'u', 'ù' => 'u', 'ü' => 'u', 'û' => 'u',
            'ñ' => 'n',
        ]);
        $limpio = preg_replace('/[^a-z0-9]+/', ' ', $limpio) ?? '';

        return trim($limpio);
    }

    public static function parsearFecha(mixed $valor, ?string $formatoForzado = null): ?string
    {
        if ($valor instanceof DateTimeInterface) {
            return $valor->format('Y-m-d');
        }

        if (! is_scalar($valor)) {
            return null;
        }

        $texto = trim((string) $valor);
        if ($texto === '') {
            return null;
        }

        $formatos = [];
        if ($formatoForzado !== null && trim($formatoForzado) !== '') {
            $formatos[] = trim($formatoForzado);
        }
        $formatos = array_values(array_unique([
            ...$formatos,
            'd-m-Y',
            'd/m/Y',
            'Y-m-d',
            'Y/m/d',
            'd-m-y',
            'd/m/y',
        ]));

        foreach ($formatos as $formato) {
            try {
                $fecha = CarbonImmutable::createFromFormat('!'.$formato, $texto);
            } catch (InvalidFormatException) {
                continue;
            }
            $errores = CarbonImmutable::getLastErrors();
            if ($fecha !== false && ($errores === false || ($errores['warning_count'] === 0 && $errores['error_count'] === 0))) {
                return $fecha->format('Y-m-d');
            }
        }

        return null;
    }

    /**
     * Convierte una celda de monto a centavos enteros con signo:
     * positivo = crédito, cero = sin movimiento, negativo = débito.
     */
    public static function parsearMontoVesCentavos(mixed $valor): ?int
    {
        if ($valor === null) {
            return null;
        }

        if (is_int($valor)) {
            return $valor * 100;
        }

        if (is_float($valor)) {
            $formateado = number_format(abs($valor), 2, '.', '');
            $centavos = Dinero::desdeDecimal($formateado);

            return $valor < 0 ? -$centavos : $centavos;
        }

        if (! is_scalar($valor)) {
            return null;
        }

        $texto = trim((string) $valor);
        if ($texto === '') {
            return null;
        }

        $texto = preg_replace('/^(bs\.?|ves)\s*/i', '', $texto) ?? $texto;
        $texto = str_replace(["\xc2\xa0", ' '], '', $texto);

        $negativo = false;
        if (str_starts_with($texto, '(') && str_ends_with($texto, ')')) {
            $negativo = true;
            $texto = substr($texto, 1, -1);
        } elseif (str_starts_with($texto, '-')) {
            $negativo = true;
            $texto = substr($texto, 1);
        } elseif (str_starts_with($texto, '+')) {
            $texto = substr($texto, 1);
        }

        if ($texto === '') {
            return null;
        }

        $ultimaComa = strrpos($texto, ',');
        $ultimoPunto = strrpos($texto, '.');

        if ($ultimaComa !== false && $ultimoPunto !== false) {
            if ($ultimaComa > $ultimoPunto) {
                $texto = str_replace('.', '', $texto);
                $texto = str_replace(',', '.', $texto);
            } else {
                $texto = str_replace(',', '', $texto);
            }
        } elseif ($ultimaComa !== false) {
            $decimales = strlen($texto) - $ultimaComa - 1;
            $texto = $decimales <= 2
                ? str_replace(',', '.', $texto)
                : str_replace(',', '', $texto);
        } elseif ($ultimoPunto !== false) {
            $decimales = strlen($texto) - $ultimoPunto - 1;
            if ($decimales > 2 && substr_count($texto, '.') >= 1) {
                $texto = str_replace('.', '', $texto);
            }
        }

        if (! preg_match('/^\d+(\.\d{1,2})?$/', $texto)) {
            return null;
        }

        $centavos = Dinero::desdeDecimal($texto);

        return $negativo ? -$centavos : $centavos;
    }

    public static function textoCelda(mixed $valor): string
    {
        if ($valor === null) {
            return '';
        }

        if ($valor instanceof DateTimeInterface) {
            return $valor->format('Y-m-d');
        }

        if (is_int($valor)) {
            return (string) $valor;
        }

        if (is_float($valor)) {
            return fmod($valor, 1.0) === 0.0
                ? number_format($valor, 0, '', '')
                : rtrim(rtrim(number_format($valor, 4, '.', ''), '0'), '.');
        }

        return is_scalar($valor) ? trim((string) $valor) : '';
    }
}
