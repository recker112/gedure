<?php

namespace App\Enums\Finanzas;

/** Monedas soportadas en Finanzas (`USD` referencial y `VES` bolívares). */
enum Moneda: string
{
    case Usd = 'USD';
    case Ves = 'VES';

    public function simbolo(): string
    {
        return match ($this) {
            self::Usd => '$',
            self::Ves => 'Bs.',
        };
    }

    public function label(): string
    {
        return match ($this) {
            self::Usd => 'Dólar (USD)',
            self::Ves => 'Bolívar (VES)',
        };
    }
}
