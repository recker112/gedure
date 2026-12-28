<?php

namespace App\Enums\Comunicacion;

enum EstadoSoporte: string
{
    case Abierto = 'abierto';
    case EnProceso = 'en_proceso';
    case Resuelto = 'resuelto';
    case Cerrado = 'cerrado';
}
