<?php

use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Models\Finanzas\CuentaBancaria;
use App\Services\Finanzas\Parsers\BicentenarioParser;
use App\Services\Finanzas\Parsers\GenericoSpreadsheetParser;
use App\Services\Finanzas\Parsers\LectorTablaBancaria;
use App\Services\Finanzas\Parsers\ParseadorValoresBancarios;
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
