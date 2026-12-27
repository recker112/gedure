<?php

use App\Enums\Finanzas\EstadoConciliacion;
use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\EstadoMovimientoBancario;
use App\Enums\Finanzas\EstadoPagoReportado;
use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Enums\Finanzas\MetodoPago;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\OrigenTasaCambio;
use App\Enums\Finanzas\TipoConcepto;
use App\Enums\Finanzas\TipoVerificacionPago;
use App\Enums\Permission;
use App\Enums\Role;
use App\Enums\Usuarios\TipoActividad;
use App\Jobs\Finanzas\ProcesarConciliacionBancaria;
use App\Models\Finanzas\ConciliacionBancaria;
use App\Models\Finanzas\CuentaBancaria;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\MovimientoBancario;
use App\Models\Finanzas\PagoReportado;
use App\Models\Finanzas\TasaCambio;
use App\Models\Usuarios\Actividad;
use App\Services\Finanzas\ConciliacionBancariaService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

function crearCuentaBicentenario(): CuentaBancaria
{
    return CuentaBancaria::query()->create([
        'banco_codigo' => '0175',
        'banco_nombre' => 'Banco Bicentenario del Pueblo (BDT)',
        'titular' => 'U.E.P. A.P.E.P. La Candelaria',
        'rif_titular' => 'J-12345678-9',
        'numero_cuenta' => '01750001230000123456',
        'tipo_cuenta' => 'corriente',
        'acepta_transferencia' => true,
        'acepta_pago_movil' => true,
        'pago_movil_telefono' => '04141234567',
        'pago_movil_documento' => 'J-12345678-9',
        'parser_formato' => FormatoEstadoCuenta::Bicentenario,
        'activa' => true,
    ]);
}

function crearPagoReportadoPrueba(CuentaBancaria $cuenta, int $repId, array $overrides = []): PagoReportado
{
    return PagoReportado::query()->create([
        'representante_id' => $repId,
        'cuenta_bancaria_id' => $cuenta->id,
        'metodo' => MetodoPago::PagoMovil,
        'banco_origen_codigo' => '0108',
        'banco_origen_nombre' => 'BBVA Provincial',
        'referencia' => '283745859',
        'referencia_normalizada' => '283745859',
        'monto_ves_centavos' => 108643,
        'fecha_pago' => '2026-11-18',
        'auto_aplicar_deudas' => false,
        'estado' => EstadoPagoReportado::Pendiente,
        ...$overrides,
    ]);
}

describe('permisos y plantilla de conciliación', function () {
    test('valida permisos de lectura, plantilla, previsualización y carga', function () {
        $cuenta = crearCuentaBicentenario();
        $rep = usuarioCon(Role::Representante);
        $soloVer = usuarioCon(Permission::FinanzasPagoShow);

        comoUsuario($rep)->getJson(route('finanzas.conciliaciones.index'))->assertForbidden();
        comoUsuario($soloVer)->getJson(route('finanzas.conciliaciones.index'))->assertOk();
        comoUsuario($soloVer)->getJson(route('finanzas.conciliaciones.plantilla'))->assertForbidden();
        comoUsuario($soloVer)->postJson(route('finanzas.conciliaciones.previsualizar'), [])->assertForbidden();
        comoUsuario($soloVer)->postJson(route('finanzas.conciliaciones.store'), [
            'cuenta_bancaria_id' => $cuenta->id,
        ])->assertForbidden();
    });

    test('descarga plantilla xlsx y csv y rechaza formato inválido', function () {
        $admin = usuarioCon(Permission::FinanzasConciliacionCreate);

        $xlsx = comoUsuario($admin)->get(route('finanzas.conciliaciones.plantilla', ['formato' => 'xlsx']))
            ->assertOk();
        expect($xlsx->headers->get('content-type'))->toContain('spreadsheetml.sheet');

        $csv = comoUsuario($admin)->get(route('finanzas.conciliaciones.plantilla', ['formato' => 'csv']))
            ->assertOk();
        expect($csv->headers->get('content-type'))->toContain('text/csv');

        comoUsuario($admin)->getJson(route('finanzas.conciliaciones.plantilla', ['formato' => 'pdf']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['formato']);
    });
});

describe('previsualización y cola de conciliación', function () {
    test('previsualiza sin escribir en BD y encola el job en la cola default', function () {
        Storage::fake('local');
        Queue::fake();

        $admin = usuarioCon(Permission::FinanzasConciliacionCreate);
        $cuenta = crearCuentaBicentenario();

        $csv = implode("\n", [
            'Bicentenario Banco Universal',
            'Movimientos 18-11-2026 al 18-11-2026',
            'Nro.;Fecha;Referencia;Código;Concepto;Débito;Crédito;Saldo',
            '1;18-11-2026;29374638;NC;Cr.Inm. 0108 283745859;0;1.086,43;2.000,00',
        ]);
        $archivo = UploadedFile::fake()->createWithContent('estado.csv', $csv);

        comoUsuario($admin)->post(route('finanzas.conciliaciones.previsualizar'), [
            'cuenta_bancaria_id' => $cuenta->id,
            'archivo' => $archivo,
        ])
            ->assertOk()
            ->assertJsonPath('data.formato_usado', 'bicentenario')
            ->assertJsonPath('data.creditos_validos', 1)
            ->assertJsonPath('data.nuevos_estimados', 1)
            ->assertJsonPath('data.duplicados_estimados', 0)
            ->assertJsonPath('data.archivo_ya_cargado', false)
            ->assertJsonPath('data.muestra.0.referencia_secundaria', '283745859');

        expect(ConciliacionBancaria::count())->toBe(0)
            ->and(MovimientoBancario::count())->toBe(0);

        $res = comoUsuario($admin)->post(route('finanzas.conciliaciones.store'), [
            'cuenta_bancaria_id' => $cuenta->id,
            'archivo' => UploadedFile::fake()->createWithContent('estado.csv', $csv),
        ])
            ->assertStatus(202)
            ->assertJsonPath('data.estado', 'pendiente');

        Queue::assertPushedOn('default', ProcesarConciliacionBancaria::class, function ($job) use ($res) {
            return $job->conciliacionId === $res->json('data.id');
        });
    });

    test('importa dos créditos idénticos en el mismo archivo y omite duplicados al re-subir', function () {
        Storage::fake('local');
        Queue::fake();
        $admin = usuarioCon(Permission::FinanzasConciliacionCreate);
        $cuenta = crearCuentaBicentenario();

        $csv = implode("\n", [
            'Nro.;Fecha;Referencia;Código;Concepto;Débito;Crédito;Saldo',
            '1;18-11-2026;555555;NC;TRANSFERENCIA A TERCEROS;0;100,00;100,00',
            '2;18-11-2026;555555;NC;TRANSFERENCIA A TERCEROS;0;100,00;200,00',
        ]);

        $c1 = app(ConciliacionBancariaService::class)->encolar(
            $cuenta,
            UploadedFile::fake()->createWithContent('estado.csv', $csv),
            null,
            $admin,
        );
        app(ConciliacionBancariaService::class)->procesar($c1->fresh());

        expect($c1->fresh()->movimientos_nuevos)->toBe(2)
            ->and($c1->fresh()->movimientos_duplicados)->toBe(0)
            ->and(MovimientoBancario::count())->toBe(2);

        $c2 = app(ConciliacionBancariaService::class)->encolar(
            $cuenta,
            UploadedFile::fake()->createWithContent('estado.csv', $csv),
            null,
            $admin,
        );
        app(ConciliacionBancariaService::class)->procesar($c2->fresh());

        expect($c2->fresh()->movimientos_nuevos)->toBe(0)
            ->and($c2->fresh()->movimientos_duplicados)->toBe(2)
            ->and(MovimientoBancario::count())->toBe(2);
    });
});

describe('emparejamiento automático y acreditación', function () {
    test('concilia automáticamente por referencia secundaria/banco origen y respeta auto_aplicar_deudas', function () {
        Storage::fake('local');
        Queue::fake();
        $admin = usuarioCon(Permission::FinanzasConciliacionCreate, Permission::FinanzasDeudaCreate);
        $rep1 = usuarioCon(Role::Representante);
        $rep2 = usuarioCon(Role::Representante);
        $cuenta = crearCuentaBicentenario();

        // 1086.43 Bs / 54.3215 = 20.00 USD exactos
        TasaCambio::query()->create([
            'moneda_origen' => 'USD',
            'tasa_x10000' => 543215,
            'fecha_valor' => '2026-11-17',
            'origen' => OrigenTasaCambio::Manual,
        ]);

        $deuda = Deuda::query()->create([
            'representante_id' => $rep2->id,
            'tipo' => TipoConcepto::Mensualidad,
            'descripcion' => 'Mensualidad Noviembre',
            'mes_correspondiente' => '2026-11',
            'moneda' => Moneda::Usd,
            'monto_original_centavos' => 2000,
            'descuento_centavos' => 0,
            'monto_centavos' => 2000,
            'pagado_centavos' => 0,
            'estado' => EstadoDeuda::Pendiente,
            'fecha_emision' => '2026-11-01',
            'fecha_vencimiento' => '2026-11-05',
            'creada_por' => $admin->id,
        ]);

        // rep1: referencia secundaria exacta y auto_aplicar_deudas = false
        $pago1 = crearPagoReportadoPrueba($cuenta, $rep1->id, [
            'referencia' => '283745859',
            'referencia_normalizada' => '283745859',
            'banco_origen_codigo' => '0108',
            'monto_ves_centavos' => 108643,
            'fecha_pago' => '2026-11-18',
            'auto_aplicar_deudas' => false,
        ]);

        // rep2: sufijo de 6 dígitos con ventana +1 día y auto_aplicar_deudas = true
        $pago2 = crearPagoReportadoPrueba($cuenta, $rep2->id, [
            'referencia' => '99334455',
            'referencia_normalizada' => '99334455',
            'banco_origen_codigo' => '0102',
            'monto_ves_centavos' => 108643,
            'fecha_pago' => '2026-11-17',
            'auto_aplicar_deudas' => true,
        ]);

        $csv = implode("\n", [
            'Nro.;Fecha;Referencia;Código;Concepto;Débito;Crédito;Saldo',
            '1;18-11-2026;29374638;NC;Cr.Inm. 0108 283745859;0;1.086,43;2.000,00',
            '2;18-11-2026;010288334455;NC;Cr.Inm. 0102 001122;0;1.086,43;3.086,43',
        ]);

        $conciliacion = app(ConciliacionBancariaService::class)->encolar(
            $cuenta,
            UploadedFile::fake()->createWithContent('estado.csv', $csv),
            null,
            $admin,
        );
        app(ConciliacionBancariaService::class)->procesar($conciliacion->fresh());

        expect($conciliacion->fresh()->estado)->toBe(EstadoConciliacion::Completado)
            ->and($conciliacion->fresh()->pagos_conciliados)->toBe(2)
            ->and($conciliacion->fresh()->pagos_ambiguos)->toBe(0)
            ->and($pago1->fresh()->estado)->toBe(EstadoPagoReportado::Verificado)
            ->and($pago1->fresh()->tipo_verificacion)->toBe(TipoVerificacionPago::Automatica)
            ->and($pago1->fresh()->monto_usd_acreditado_centavos)->toBe(2000)
            ->and(Monedero::where('user_id', $rep1->id)->first()->saldo_centavos)->toBe(2000)
            ->and($pago2->fresh()->estado)->toBe(EstadoPagoReportado::Verificado)
            ->and($deuda->fresh()->estado)->toBe(EstadoDeuda::Pagada)
            ->and(Monedero::where('user_id', $rep2->id)->first()->saldo_centavos)->toBe(0)
            ->and(MovimientoBancario::where('estado', EstadoMovimientoBancario::Conciliado)->count())->toBe(2)
            ->and(Actividad::where('tipo', TipoActividad::PagoVerificado)->count())->toBe(2);
    });

    test('marca en revisión ante empate de movimientos, disputa entre pagos o falta de tasa BCV', function () {
        Storage::fake('local');
        Queue::fake();
        $admin = usuarioCon(Permission::FinanzasConciliacionCreate);
        $rep1 = usuarioCon(Role::Representante);
        $rep2 = usuarioCon(Role::Representante);
        $rep3 = usuarioCon(Role::Representante);
        $cuenta = crearCuentaBicentenario();

        // Tasa solo desde el 2026-11-18: el pago del 2026-11-10 no tendrá tasa <= fecha_pago
        TasaCambio::query()->create([
            'moneda_origen' => 'USD',
            'tasa_x10000' => 543215,
            'fecha_valor' => '2026-11-18',
            'origen' => OrigenTasaCambio::Manual,
        ]);

        // Empate: 2 movimientos con misma ref/monto/fecha
        $pagoEmpate = crearPagoReportadoPrueba($cuenta, $rep1->id, [
            'referencia' => '777777',
            'referencia_normalizada' => '777777',
            'banco_origen_codigo' => '0175',
            'monto_ves_centavos' => 50000,
            'fecha_pago' => '2026-11-18',
        ]);

        // Disputa: 2 pagos apuntando al mismo movimiento
        $pagoDisp1 = crearPagoReportadoPrueba($cuenta, $rep1->id, [
            'referencia' => '888888',
            'referencia_normalizada' => '888888',
            'banco_origen_codigo' => '0175',
            'monto_ves_centavos' => 60000,
            'fecha_pago' => '2026-11-18',
        ]);
        $pagoDisp2 = crearPagoReportadoPrueba($cuenta, $rep2->id, [
            'referencia' => '888888',
            'referencia_normalizada' => '888888',
            'banco_origen_codigo' => '0175',
            'monto_ves_centavos' => 60000,
            'fecha_pago' => '2026-11-18',
        ]);

        // Sin tasa BCV <= 2026-11-10
        $pagoSinTasa = crearPagoReportadoPrueba($cuenta, $rep3->id, [
            'referencia' => '999999',
            'referencia_normalizada' => '999999',
            'banco_origen_codigo' => '0175',
            'monto_ves_centavos' => 70000,
            'fecha_pago' => '2026-11-10',
        ]);

        $csv = implode("\n", [
            'Nro.;Fecha;Referencia;Código;Concepto;Débito;Crédito;Saldo',
            '1;18-11-2026;777777;NC;TRANSFERENCIA A TERCEROS;0;500,00;500,00',
            '2;18-11-2026;777777;NC;TRANSFERENCIA A TERCEROS;0;500,00;1.000,00',
            '3;18-11-2026;888888;NC;TRANSFERENCIA A TERCEROS;0;600,00;1.600,00',
            '4;10-11-2026;999999;NC;TRANSFERENCIA A TERCEROS;0;700,00;2.300,00',
        ]);

        $conciliacion = app(ConciliacionBancariaService::class)->encolar(
            $cuenta,
            UploadedFile::fake()->createWithContent('estado.csv', $csv),
            null,
            $admin,
        );
        app(ConciliacionBancariaService::class)->procesar($conciliacion->fresh());

        expect($conciliacion->fresh()->pagos_conciliados)->toBe(0)
            ->and($conciliacion->fresh()->pagos_ambiguos)->toBe(4)
            ->and($pagoEmpate->fresh()->estado)->toBe(EstadoPagoReportado::EnRevision)
            ->and($pagoDisp1->fresh()->estado)->toBe(EstadoPagoReportado::EnRevision)
            ->and($pagoDisp2->fresh()->estado)->toBe(EstadoPagoReportado::EnRevision)
            ->and($pagoSinTasa->fresh()->estado)->toBe(EstadoPagoReportado::EnRevision)
            ->and($pagoSinTasa->fresh()->motivo_revision)->toContain('tasa BCV')
            ->and(Monedero::count())->toBe(0)
            ->and(MovimientoBancario::where('estado', EstadoMovimientoBancario::Disponible)->count())->toBe(4);
    });

    test('previsualiza y concilia automáticamente un pago usando un PDF de Banco de Venezuela (BDV)', function () {
        Storage::fake('local');
        Queue::fake();

        $admin = usuarioCon(Permission::FinanzasConciliacionCreate);
        $rep = usuarioCon(Role::Representante);

        $cuentaBdv = CuentaBancaria::query()->create([
            'banco_codigo' => '0102',
            'banco_nombre' => 'Banco de Venezuela',
            'titular' => 'U.E.P. A.P.E.P. La Candelaria',
            'rif_titular' => 'J-12345678-9',
            'numero_cuenta' => '01020001230000123456',
            'tipo_cuenta' => 'corriente',
            'acepta_transferencia' => true,
            'acepta_pago_movil' => true,
            'pago_movil_telefono' => '04141234567',
            'pago_movil_documento' => 'J-12345678-9',
            'parser_formato' => FormatoEstadoCuenta::Bdv,
            'activa' => true,
        ]);

        TasaCambio::query()->create([
            'tasa_x10000' => 500000,
            'fecha_valor' => '2026-09-02',
            'origen' => OrigenTasaCambio::Manual,
            'registrado_por' => $admin->id,
        ]);

        $pago = crearPagoReportadoPrueba($cuentaBdv, $rep->id, [
            'banco_origen_codigo' => '0191',
            'banco_origen_nombre' => 'Banco Nacional de Crédito (BNC)',
            'referencia' => '678902',
            'referencia_normalizada' => '678902',
            'monto_ves_centavos' => 100000,
            'fecha_pago' => '2026-09-02',
        ]);

        $html = <<<'HTML'
        <!DOCTYPE html>
        <html><head><meta charset="utf-8"><style>
          body { font-family: DejaVu Sans, sans-serif; font-size: 8px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { text-align: left; padding: 2px 3px; }
        </style></head><body>
          <table>
            <thead><tr><th>Referencia</th><th>Descripción</th><th>Fecha</th><th>Mov</th><th>Débito</th><th>Crédito</th><th>Saldo</th></tr></thead>
            <tbody>
              <tr><td></td><td>SALDO INICIAL</td><td>01/09/2026</td><td>SI</td><td>0,00</td><td>0,00</td><td>500,00</td></tr>
              <tr><td>0012345678902</td><td>PAGO RECIBIDO OTROS BANCOS 0191</td><td>02/09/2026</td><td>NC</td><td>0,00</td><td>1.000,00</td><td>1.500,00</td></tr>
            </tbody>
          </table>
        </body></html>
        HTML;

        $pdfBytes = Pdf::loadHTML($html)->setPaper('letter', 'landscape')->output();
        $archivo = UploadedFile::fake()->createWithContent('bdv_estado.pdf', $pdfBytes);

        comoUsuario($admin)->post(route('finanzas.conciliaciones.previsualizar'), [
            'cuenta_bancaria_id' => $cuentaBdv->id,
            'archivo' => $archivo,
        ])
            ->assertOk()
            ->assertJsonPath('data.formato_usado', 'bdv')
            ->assertJsonPath('data.creditos_validos', 1)
            ->assertJsonPath('data.nuevos_estimados', 1);

        $storeRes = comoUsuario($admin)->post(route('finanzas.conciliaciones.store'), [
            'cuenta_bancaria_id' => $cuentaBdv->id,
            'archivo' => UploadedFile::fake()->createWithContent('bdv_estado.pdf', $pdfBytes),
        ])->assertStatus(202);

        $conciliacion = ConciliacionBancaria::query()->findOrFail($storeRes->json('data.id'));
        app(ConciliacionBancariaService::class)->procesar($conciliacion);

        expect($conciliacion->fresh()->estado)->toBe(EstadoConciliacion::Completado)
            ->and($conciliacion->fresh()->pagos_conciliados)->toBe(1)
            ->and($pago->fresh()->estado)->toBe(EstadoPagoReportado::Verificado)
            ->and($pago->fresh()->tipo_verificacion)->toBe(TipoVerificacionPago::Automatica)
            ->and(Monedero::query()->where('user_id', $rep->id)->first()?->saldo_centavos)->toBe(2000);
    });
});
