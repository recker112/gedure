<?php

namespace App\Enums\Finanzas;

/** Perfil de parser para importar estados de cuenta bancarios. */
enum FormatoEstadoCuenta: string
{
    case Bdv = 'bdv';
    case Bicentenario = 'bicentenario';
    case GenericoCsv = 'generico_csv';
    case GenericoXlsx = 'generico_xlsx';
}
