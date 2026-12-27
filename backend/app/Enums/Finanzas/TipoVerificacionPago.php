<?php

namespace App\Enums\Finanzas;

enum TipoVerificacionPago: string
{
    case Automatica = 'automatica';
    case Manual = 'manual';
}
