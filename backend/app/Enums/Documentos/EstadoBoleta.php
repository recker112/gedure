<?php

namespace App\Enums\Documentos;

/**
 * Estado de visibilidad de una boleta PDF generada (`boletas.estado`).
 */
enum EstadoBoleta: string
{
    case Borrador = 'borrador';
    case Publicada = 'publicada';

    public function label(): string
    {
        return match ($this) {
            self::Borrador => 'Borrador',
            self::Publicada => 'Publicada',
        };
    }
}
