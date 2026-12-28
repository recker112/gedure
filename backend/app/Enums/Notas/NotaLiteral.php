<?php

namespace App\Enums\Notas;

/**
 * Calificación cualitativa de Educación Primaria (docs/fases/fase-3-notas.md §2.1 y §3.1).
 * Nunca se muestran números en Primaria; los valores ordinales `5..1` se usan
 * únicamente internamente para sugerir el literal anual al docente guía.
 */
enum NotaLiteral: string
{
    case A = 'A';
    case B = 'B';
    case C = 'C';
    case D = 'D';
    case E = 'E';

    /** Valor ordinal interno (`A = 5` .. `E = 1`) para sugerir el literal anual. */
    public function valorOrdinal(): int
    {
        return match ($this) {
            self::A => 5,
            self::B => 4,
            self::C => 3,
            self::D => 2,
            self::E => 1,
        };
    }

    /** Convierte un ordinal redondeado (`1..5`) de vuelta a su literal. */
    public static function desdeOrdinal(int $ordinal): self
    {
        return match (max(1, min(5, $ordinal))) {
            5 => self::A,
            4 => self::B,
            3 => self::C,
            2 => self::D,
            default => self::E,
        };
    }

    /** Descripción de referencia de la escala literal. */
    public function label(): string
    {
        return __('notas.nota_literal.'.$this->value);
    }
}
