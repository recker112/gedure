<?php

namespace App\Enums\Finanzas;

/** Categoría de un concepto de cobro, lote o deuda. */
enum TipoConcepto: string
{
    case Mensualidad = 'mensualidad';
    case Inscripcion = 'inscripcion';
    case Otro = 'otro';

    public function label(): string
    {
        return match ($this) {
            self::Mensualidad => 'Mensualidad',
            self::Inscripcion => 'Inscripción',
            self::Otro => 'Otro',
        };
    }
}
