<?php

namespace App\Enums\Finanzas;

/** Origen de un abono aplicado a una deuda (`pago_verificado` reservado para Fase 6). */
enum OrigenAbono: string
{
    case Monedero = 'monedero';
    case Taquilla = 'taquilla';
    case PagoVerificado = 'pago_verificado';
}
