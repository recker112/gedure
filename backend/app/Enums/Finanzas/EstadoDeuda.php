<?php

namespace App\Enums\Finanzas;

/** Estado administrativo guardado de una deuda (`vencida` es un estado derivado). */
enum EstadoDeuda: string
{
    case Pendiente = 'pendiente';
    case Parcial = 'parcial';
    case Pagada = 'pagada';
    case Exonerada = 'exonerada';
    case Anulada = 'anulada';

    public function admiteAbono(): bool
    {
        return $this === self::Pendiente || $this === self::Parcial;
    }
}
