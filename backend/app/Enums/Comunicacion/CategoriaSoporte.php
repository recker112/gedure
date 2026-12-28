<?php

namespace App\Enums\Comunicacion;

enum CategoriaSoporte: string
{
    case Error = 'error';
    case Duda = 'duda';
    case Sugerencia = 'sugerencia';
    case Contacto = 'contacto';
}
