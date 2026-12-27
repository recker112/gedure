<?php

namespace App\Enums\Finanzas;

enum MetodoPago: string
{
    case PagoMovil = 'pago_movil';
    case Transferencia = 'transferencia';
}
