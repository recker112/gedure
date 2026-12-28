<?php

namespace App\Enums\Comunicacion;

enum EstadoComunicado: string
{
    case Borrador = 'borrador';
    case Enviando = 'enviando';
    case Publicado = 'publicado';
    case Archivado = 'archivado';
}
