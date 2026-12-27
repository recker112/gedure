<?php

namespace App\Enums\Finanzas;

enum TipoCuentaBancaria: string
{
    case Corriente = 'corriente';
    case Ahorro = 'ahorro';
}
