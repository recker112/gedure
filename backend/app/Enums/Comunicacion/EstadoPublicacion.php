<?php

namespace App\Enums\Comunicacion;

enum EstadoPublicacion: string
{
    case Borrador = 'borrador';
    case Publicada = 'publicada';
    case Archivada = 'archivada';
}
