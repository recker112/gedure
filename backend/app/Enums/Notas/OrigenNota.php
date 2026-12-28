<?php

namespace App\Enums\Notas;

/**
 * Origen de una nota definitiva de lapso (`notas_lapso.origen`).
 */
enum OrigenNota: string
{
    case Directa = 'directa';
    case Cuaderno = 'cuaderno';
    case Correccion = 'correccion';

    public function label(): string
    {
        return __('notas.origen_nota.'.$this->value);
    }
}
