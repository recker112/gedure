<?php

use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Models\Finanzas\CuentaBancaria;
use App\Services\Finanzas\Parsers\BdvParser;
use App\Services\Finanzas\Parsers\BicentenarioParser;
use App\Services\Finanzas\Parsers\GenericoSpreadsheetParser;
use App\Services\Finanzas\Parsers\LectorPdfBancario;
use App\Services\Finanzas\Parsers\LectorTablaBancaria;
use App\Services\Finanzas\Parsers\ParseadorValoresBancarios;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Validation\ValidationException;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\XLSX\Writer as XlsxWriter;
use Tests\TestCase;

uses(TestCase::class);

function cuentaPrueba(FormatoEstadoCuenta $formato = FormatoEstadoCuenta::Bicentenario, ?array $config = null): CuentaBancaria
{
    $cuenta = new CuentaBancaria([
        'banco_codigo' => '0175',
        'banco_nombre' => 'Banco Bicentenario',
        'titular' => 'Plantel',
        'rif_titular' => 'J-12345678-9',
        'parser_formato' => $formato,
        'parser_config' => $config,
    ]);

    return $cuenta;
}

function archivoTemporal(string $extension, string $contenido): string
{
    $ruta = sys_get_temp_dir().'/gedure_parser_'.uniqid('', true).'.'.$extension;
    file_put_contents($ruta, $contenido);

    return $ruta;
}

test('parsea montos venezolanos y estándar sin pérdida de precisión', function (mixed $entrada, ?int $esperado) {
    expect(ParseadorValoresBancarios::parsearMontoVesCentavos($entrada))->toBe($esperado);
})->with([
    ['117,48', 11748],
    ['1.234,56', 123456],
    ['Bs. 2.500,00', 250000],
    ['1,234.56', 123456],
    ['1234.56', 123456],
    ['400', 40000],
    ['-50,25', -5025],
    [0, 0],
    [125.5, 12550],
    ['', null],
    ['abc', null],
]);

test('BicentenarioParser lee CSV UTF-8 con punto y coma, metadatos previos, Cr.Inm. y TRANSFERENCIA A TERCEROS', function () {
    $csv = implode("\n", [
        'Bicentenario Banco Universal',
        'Movimientos 18-11-2026 al 18-11-2026',
        'Nro.;Fecha;Referencia;Código;Concepto;Débito;Crédito;Saldo',
        '1;18-11-2026;0029374638;NC;Cr.Inm. 0108 283745859;0;117,48;400',
        '2;18-11-2026;347384734;NC;TRANSFERENCIA A TERCEROS;0;1.234,56;1.634,56',
        '3;18-11-2026;999888777;ND;Comisión bancaria;12,50;0;1.622,06',
        '4;18-11-2026;555666777;NC;Pago sin formato estándar;0;39,20;1.661,26',
        '5;fecha-mala;888999000;NC;Cr.Inm. 0102 0000121316;0;50,00;1.711,26',
    ]);
    $ruta = archivoTemporal('csv', $csv);

    try {
        $res = (new BicentenarioParser(new LectorTablaBancaria))->parsear($ruta, 'csv', cuentaPrueba());

        expect($res->formatoUsado)->toBe('bicentenario')
            ->and($res->totalFilas)->toBe(5)
            ->and($res->movimientos)->toHaveCount(3)
            ->and($res->incidencias)->toHaveCount(1)
            ->and($res->movimientos[0]->fechaMovimiento)->toBe('2026-11-18')
            ->and($res->movimientos[0]->referenciaNormalizada)->toBe('29374638')
            ->and($res->movimientos[0]->bancoOrigenCodigo)->toBe('0108')
            ->and($res->movimientos[0]->referenciaSecundaria)->toBe('283745859')
            ->and($res->movimientos[0]->montoVesCentavos)->toBe(11748)
            ->and($res->movimientos[1]->bancoOrigenCodigo)->toBe('0175')
            ->and($res->movimientos[1]->referenciaSecundaria)->toBeNull()
            ->and($res->movimientos[1]->montoVesCentavos)->toBe(123456)
            ->and($res->movimientos[2]->bancoOrigenCodigo)->toBeNull()
            ->and($res->movimientos[2]->referenciaSecundaria)->toBeNull()
            ->and($res->movimientos[2]->montoVesCentavos)->toBe(3920);
    } finally {
        @unlink($ruta);
    }
});

test('BicentenarioParser soporta CSV ISO-8859-1 con comas y parser_config personalizado', function () {
    $utf8 = implode("\n", [
        'Título',
        'Nro.,Fecha,Ref.,Cod.,Descripción,Débito,Crédito',
        '1,18/11/2026,112233,DEP,Abono matrícula,0,"250.50"',
    ]);
    $latin1 = mb_convert_encoding($utf8, 'Windows-1252', 'UTF-8');
    $ruta = archivoTemporal('csv', $latin1);

    try {
        $cuenta = cuentaPrueba(FormatoEstadoCuenta::Bicentenario, [
            'delimitador' => ',',
            'fila_encabezado' => 2,
            'codigos_credito' => ['DEP'],
        ]);
        $res = (new BicentenarioParser(new LectorTablaBancaria))->parsear($ruta, 'csv', $cuenta);

        expect($res->movimientos)->toHaveCount(1)
            ->and($res->movimientos[0]->referencia)->toBe('112233')
            ->and($res->movimientos[0]->montoVesCentavos)->toBe(25050)
            ->and($res->movimientos[0]->descripcion)->toBe('Abono matrícula');
    } finally {
        @unlink($ruta);
    }
});

test('BicentenarioParser lee tabla HTML con extensión .xls exportada por la banca en línea', function () {
    $html = <<<'HTML'
    <!DOCTYPE html>
    <html><body>
      <table>
        <tr><td colspan="8">Bicentenario Banco Universal</td></tr>
        <tr><td colspan="8">Movimientos 18-11-2026 al 18-11-2026</td></tr>
        <tr><th>Nro.</th><th>Fecha</th><th>Referencia</th><th>Código</th><th>Concepto</th><th>Débito</th><th>Crédito</th><th>Saldo</th></tr>
        <tr><td>1</td><td>18-11-2026</td><td>347384734</td><td>NC</td><td>Cr.Inm. 0102 0000121316</td><td>0</td><td>78,32</td><td>400</td></tr>
        <tr><td>2</td><td>18-11-2026</td><td>10000001</td><td>ND</td><td>Cargo</td><td>5,00</td><td>0</td><td>395</td></tr>
      </table>
    </body></html>
    HTML;
    $ruta = archivoTemporal('xls', $html);

    try {
        $res = (new BicentenarioParser(new LectorTablaBancaria))->parsear($ruta, 'xls', cuentaPrueba());

        expect($res->movimientos)->toHaveCount(1)
            ->and($res->movimientos[0]->referencia)->toBe('347384734')
            ->and($res->movimientos[0]->referenciaSecundariaNormalizada)->toBe('121316')
            ->and($res->movimientos[0]->bancoOrigenCodigo)->toBe('0102')
            ->and($res->movimientos[0]->montoVesCentavos)->toBe(7832);
    } finally {
        @unlink($ruta);
    }
});

test('BicentenarioParser y GenericoSpreadsheetParser leen archivos XLSX', function () {
    $rutaBic = sys_get_temp_dir().'/gedure_bic_'.uniqid('', true).'.xlsx';
    $rutaGen = sys_get_temp_dir().'/gedure_gen_'.uniqid('', true).'.xlsx';

    $w1 = new XlsxWriter;
    $w1->openToFile($rutaBic);
    $w1->addRow(Row::fromValues(['Bicentenario Banco Universal']));
    $w1->addRow(Row::fromValues(['Movimientos 18-11-2026 al 18-11-2026']));
    $w1->addRow(Row::fromValues(['Nro.', 'Fecha', 'Referencia', 'Código', 'Concepto', 'Débito', 'Crédito', 'Saldo']));
    $w1->addRow(Row::fromValues(['1', '18-11-2026', '289583754', 'NC', 'Cr.Inm. 0108 0100033748', '0', '39,16', '40']));
    $w1->close();

    $w2 = new XlsxWriter;
    $w2->openToFile($rutaGen);
    $w2->addRow(Row::fromValues(['fecha', 'referencia', 'monto', 'descripcion', 'banco_origen']));
    $w2->addRow(Row::fromValues(['2026-11-18', '00445566', '150,00', 'Pago mensualidad', '0134']));
    $w2->addRow(Row::fromValues(['2026-11-18', '00445567', '-20,00', 'Débito', '0134']));
    $w2->addRow(Row::fromValues(['mal-fecha', '00445568', '10,00', 'Error', '0134']));
    $w2->close();

    try {
        $lector = new LectorTablaBancaria;
        $r1 = (new BicentenarioParser($lector))->parsear($rutaBic, 'xlsx', cuentaPrueba());
        $r2 = (new GenericoSpreadsheetParser($lector))->parsear($rutaGen, 'xlsx', cuentaPrueba(FormatoEstadoCuenta::GenericoXlsx));

        expect($r1->movimientos)->toHaveCount(1)
            ->and($r1->movimientos[0]->bancoOrigenCodigo)->toBe('0108')
            ->and($r1->movimientos[0]->referenciaSecundariaNormalizada)->toBe('100033748')
            ->and($r1->movimientos[0]->montoVesCentavos)->toBe(3916)
            ->and($r2->movimientos)->toHaveCount(1)
            ->and($r2->incidencias)->toHaveCount(1)
            ->and($r2->movimientos[0]->bancoOrigenCodigo)->toBe('0134')
            ->and($r2->movimientos[0]->referenciaNormalizada)->toBe('445566')
            ->and($r2->movimientos[0]->montoVesCentavos)->toBe(15000);
    } finally {
        @unlink($rutaBic);
        @unlink($rutaGen);
    }
});

test('BdvParser lee PDF multipágina sintético, concatena descripciones y extrae banco origen sin confundir cédulas', function () {
    $html = <<<'HTML'
    <!DOCTYPE html>
    <html><head><meta charset="utf-8"><style>
      body { font-family: DejaVu Sans, sans-serif; font-size: 8px; }
      table { width: 100%; border-collapse: collapse; }
      th, td { text-align: left; padding: 2px 3px; vertical-align: top; }
      .page-break { page-break-after: always; }
    </style></head><body>
      <table class="page-break">
        <thead><tr><th>Referencia</th><th>Descripción</th><th>Fecha</th><th>Mov</th><th>Débito</th><th>Crédito</th><th>Saldo</th></tr></thead>
        <tbody>
          <tr><td></td><td>SALDO INICIAL</td><td>01/09/2026</td><td>SI</td><td>0,00</td><td>0,00</td><td>10.000,00</td></tr>
          <tr><td>0012345678901</td><td>COM MANTENIMIENTO DE CUENTA</td><td>01/09/2026</td><td>ND</td><td>-10,00</td><td>0,00</td><td>9.990,00</td></tr>
          <tr><td>0012345678902</td><td>PAGO RECIBIDO OTROS BANCOS 0191<br>V12345678</td><td>02/09/2026</td><td>NC</td><td>0,00</td><td>1.250,50</td><td>11.240,50</td></tr>
        </tbody>
      </table>
      <div>Banco de Venezuela, S.A. Banco Universal © RIF G-20009997-6.</div>
      <div>Pagina: 1/2</div>
      <table>
        <thead><tr><th>Referencia</th><th>Descripción</th><th>Fecha</th><th>Mov</th><th>Débito</th><th>Crédito</th><th>Saldo</th></tr></thead>
        <tbody>
          <tr><td>009876543210</td><td>TRANSF RECIBIDA BDV V87654321<br>ANA PEREZ</td><td>03/09/2026</td><td>NC</td><td>0,00</td><td>2.500,00</td><td>13.740,50</td></tr>
        </tbody>
      </table>
      <div>Pagina: 2/2</div>
    </body></html>
    HTML;

    $pdfBinario = Pdf::loadHTML($html)->setPaper('letter', 'landscape')->output();
    $ruta = archivoTemporal('pdf', $pdfBinario);

    try {
        $cuenta = new CuentaBancaria([
            'banco_codigo' => '0102',
            'banco_nombre' => 'Banco de Venezuela',
            'titular' => 'Plantel',
            'rif_titular' => 'J-12345678-9',
            'parser_formato' => FormatoEstadoCuenta::Bdv,
        ]);

        $res = (new BdvParser(new LectorPdfBancario, new LectorTablaBancaria))->parsear($ruta, 'pdf', $cuenta);

        expect($res->formatoUsado)->toBe('bdv')
            ->and($res->totalFilas)->toBe(3)
            ->and($res->movimientos)->toHaveCount(2)
            ->and($res->incidencias)->toBe([])
            ->and($res->movimientos[0]->fechaMovimiento)->toBe('2026-09-02')
            ->and($res->movimientos[0]->referencia)->toBe('0012345678902')
            ->and($res->movimientos[0]->bancoOrigenCodigo)->toBe('0191')
            ->and($res->movimientos[0]->referenciaSecundaria)->toBeNull()
            ->and($res->movimientos[0]->montoVesCentavos)->toBe(125050)
            ->and($res->movimientos[0]->descripcion)->toContain('V12345678')
            ->and($res->movimientos[1]->fechaMovimiento)->toBe('2026-09-03')
            ->and($res->movimientos[1]->referencia)->toBe('009876543210')
            ->and($res->movimientos[1]->bancoOrigenCodigo)->toBe('0102')
            ->and($res->movimientos[1]->referenciaSecundaria)->toBeNull()
            ->and($res->movimientos[1]->montoVesCentavos)->toBe(250000)
            ->and($res->movimientos[1]->descripcion)->toContain('ANA PEREZ');
    } finally {
        @unlink($ruta);
    }
});

test('BdvParser lee CSV y XLSX con columnas de BDV', function () {
    $csv = implode("\n", [
        'Referencia;Descripción;Fecha;Mov;Débito;Crédito;Saldo',
        ';SALDO INICIAL;01/09/2026;SI;0,00;0,00;100,00',
        '0012345678903;PAGO RECIBIDO OTROS BANCOS 0105;02/09/2026;NC;0,00;345,67;445,67',
        '0012345678904;TRANSF RECIBIDA BDV V15000111;02/09/2026;NC;0,00;500,00;945,67',
        '0012345678905;COMISION;02/09/2026;ND;-5,00;0,00;940,67',
    ]);
    $rutaCsv = archivoTemporal('csv', $csv);
    $rutaXlsx = sys_get_temp_dir().'/gedure_bdv_'.uniqid('', true).'.xlsx';

    $writer = new XlsxWriter;
    $writer->openToFile($rutaXlsx);
    $writer->addRow(Row::fromValues(['Referencia', 'Descripción', 'Fecha', 'Mov', 'Débito', 'Crédito', 'Saldo']));
    $writer->addRow(Row::fromValues(['0012345678906', 'PAGO RECIBIDO OTROS BANCOS 0134', '03/09/2026', 'NC', '0,00', '120,00', '1.060,67']));
    $writer->close();

    try {
        $cuenta = new CuentaBancaria([
            'banco_codigo' => '0102',
            'banco_nombre' => 'Banco de Venezuela',
            'titular' => 'Plantel',
            'rif_titular' => 'J-12345678-9',
            'parser_formato' => FormatoEstadoCuenta::Bdv,
        ]);
        $parser = new BdvParser(new LectorPdfBancario, new LectorTablaBancaria);

        $rCsv = $parser->parsear($rutaCsv, 'csv', $cuenta);
        $rXlsx = $parser->parsear($rutaXlsx, 'xlsx', $cuenta);

        expect($rCsv->formatoUsado)->toBe('bdv')
            ->and($rCsv->movimientos)->toHaveCount(2)
            ->and($rCsv->movimientos[0]->bancoOrigenCodigo)->toBe('0105')
            ->and($rCsv->movimientos[0]->montoVesCentavos)->toBe(34567)
            ->and($rCsv->movimientos[1]->bancoOrigenCodigo)->toBe('0102')
            ->and($rCsv->movimientos[1]->montoVesCentavos)->toBe(50000)
            ->and($rXlsx->formatoUsado)->toBe('bdv')
            ->and($rXlsx->movimientos)->toHaveCount(1)
            ->and($rXlsx->movimientos[0]->bancoOrigenCodigo)->toBe('0134')
            ->and($rXlsx->movimientos[0]->montoVesCentavos)->toBe(12000);
    } finally {
        @unlink($rutaCsv);
        @unlink($rutaXlsx);
    }
});

test('parsers de hoja de cálculo rechazan archivos PDF con ValidationException', function () {
    $pdfBinario = "%PDF-1.4\n1 0 obj <<>> endobj\n%%EOF";
    $ruta = archivoTemporal('pdf', $pdfBinario);

    try {
        $lector = new LectorTablaBancaria;

        expect(fn () => (new BicentenarioParser($lector))->parsear($ruta, 'pdf', cuentaPrueba()))
            ->toThrow(ValidationException::class);

        expect(fn () => (new GenericoSpreadsheetParser($lector))->parsear($ruta, 'pdf', cuentaPrueba(FormatoEstadoCuenta::GenericoCsv)))
            ->toThrow(ValidationException::class);
    } finally {
        @unlink($ruta);
    }
});
