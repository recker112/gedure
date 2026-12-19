<?php

namespace App\Enums\Finanzas;

/** Origen del registro de una tasa de cambio oficial. */
enum OrigenTasaCambio: string
{
    case BcvAuto = 'bcv_auto';
    case Manual = 'manual';
}
