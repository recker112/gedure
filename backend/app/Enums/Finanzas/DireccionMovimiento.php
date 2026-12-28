<?php

namespace App\Enums\Finanzas;

/** Dirección contable de un movimiento del monedero. */
enum DireccionMovimiento: string
{
    case Credito = 'credito';
    case Debito = 'debito';
}
