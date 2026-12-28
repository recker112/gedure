<?php

namespace App\Services\Finanzas\Parsers;

use App\Enums\Finanzas\FormatoEstadoCuenta;

class ParserEstadoCuentaFactory
{
    public function __construct(
        private readonly BdvParser $bdv,
        private readonly BicentenarioParser $bicentenario,
        private readonly GenericoSpreadsheetParser $generico,
    ) {}

    public function resolver(FormatoEstadoCuenta $formato): EstadoCuentaParser
    {
        return match ($formato) {
            FormatoEstadoCuenta::Bdv => $this->bdv,
            FormatoEstadoCuenta::Bicentenario => $this->bicentenario,
            FormatoEstadoCuenta::GenericoCsv, FormatoEstadoCuenta::GenericoXlsx => $this->generico,
        };
    }
}
