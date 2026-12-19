<?php

namespace App\Enums\Finanzas;

/** Estado de ejecución de un lote masivo de deudas en cola. */
enum EstadoLoteFinanza: string
{
    case Pendiente = 'pendiente';
    case Procesando = 'procesando';
    case Completado = 'completado';
    case Fallido = 'fallido';
}
