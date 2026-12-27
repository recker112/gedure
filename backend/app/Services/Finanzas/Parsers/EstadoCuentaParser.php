<?php

namespace App\Services\Finanzas\Parsers;

use App\Models\Finanzas\CuentaBancaria;

interface EstadoCuentaParser
{
    public function parsear(string $rutaArchivo, string $extension, CuentaBancaria $cuenta): ResultadoParseoEstadoCuenta;
}
