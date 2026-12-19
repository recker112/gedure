<?php

namespace App\Enums\Finanzas;

/** Origen de un lote masivo de deudas. */
enum OrigenLoteFinanza: string
{
    case Manual = 'manual';
    case Automatico = 'automatico';
}
