<?php

namespace App\Enums\Finanzas;

enum EstadoConciliacion: string
{
    case Pendiente = 'pendiente';
    case Procesando = 'procesando';
    case Completado = 'completado';
    case Fallido = 'fallido';
}
