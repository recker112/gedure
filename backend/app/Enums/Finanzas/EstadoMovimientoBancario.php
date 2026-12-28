<?php

namespace App\Enums\Finanzas;

enum EstadoMovimientoBancario: string
{
    case Disponible = 'disponible';
    case Conciliado = 'conciliado';
    case Ignorado = 'ignorado';
}
