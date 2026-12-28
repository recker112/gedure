<?php

use App\Enums\Finanzas\EstadoConciliacion;
use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\EstadoMovimientoBancario;
use App\Enums\Finanzas\EstadoPagoReportado;
use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\OrigenTasaCambio;
use App\Enums\Finanzas\TipoConcepto;
use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Finanzas\ConciliacionBancaria;
use App\Models\Finanzas\CuentaBancaria;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\MovimientoBancario;
use App\Models\Finanzas\PagoReportado;
use App\Models\Finanzas\TasaCambio;
use Carbon\CarbonImmutable;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

function crearCuentaActiva(array $overrides = []): CuentaBancaria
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
        'parser_config' => ['delimitador' => ';'],
        'activa' => true,
        'instrucciones' => 'Indicar cédula del representante.',
        ...$overrides,
    ]);
}

function pngMinimo(string $nombre = 'recibo.png'): UploadedFile
{
    // PNG válido de 1x1 px (no requiere extensión GD).
    $bytes = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=');

    return UploadedFile::fake()->createWithContent($nombre, $bytes);
}

function fechaHoyCaracas(): string
{
    return CarbonImmutable::now((string) config('app.school_timezone', 'America/Caracas'))->toDateString();
}

describe('permisos y cuentas bancarias visibles', function () {
    test('exige permisos de mis-finanzas para consultar y reportar pagos', function () {
        $profesor = usuarioCon(Role::Profesor);
        $soloLectura = usuarioCon(Permission::MisFinanzasCuentaShow);

        comoUsuario($profesor)->getJson(route('mis-finanzas.cuentas-bancarias.index'))->assertForbidden();
        comoUsuario($profesor)->getJson(route('mis-finanzas.pagos.index'))->assertForbidden();
        comoUsuario($profesor)->postJson(route('mis-finanzas.pagos.store'), [])->assertForbidden();

        comoUsuario($soloLectura)->getJson(route('mis-finanzas.cuentas-bancarias.index'))->assertOk();
        comoUsuario($soloLectura)->postJson(route('mis-finanzas.pagos.store'), [])->assertForbidden();
        comoUsuario($soloLectura)->postJson(route('mis-finanzas.pagos.cancelar', 1))->assertForbidden();
    });

    test('lista solo cuentas activas sin exponer parser_formato ni parser_config', function () {
        $rep = usuarioCon(Role::Representante);
        $activa = crearCuentaActiva();
        crearCuentaActiva(['banco_nombre' => 'Cuenta Inactiva', 'activa' => false]);

        $res = comoUsuario($rep)->getJson(route('mis-finanzas.cuentas-bancarias.index'))
            ->assertOk()
            ->assertJsonCount(1, 'data.cuentas')
            ->assertJsonPath('data.cuentas.0.id', $activa->id)
            ->assertJsonPath('data.auto_aplicar_pagos_verificados', false);

        expect($res->json('data.cuentas.0'))->not->toHaveKeys(['parser_formato', 'parser_config'])
            ->and($res->json('data.bancos_ve'))->not->toBeEmpty();
    });
});

describe('reporte, comprobante y auto-conciliación', function () {
    test('reporta pago con comprobante privado y activa tiene_finanzas en sesión', function () {
        Storage::fake('local');
        $rep = usuarioCon(Role::Representante);
        $cuenta = crearCuentaActiva();

        comoUsuario($rep)->postJson(route('auth.relogin'))
            ->assertOk()
            ->assertJsonPath('user.tiene_finanzas', false);

        $res = comoUsuario($rep)->post(route('mis-finanzas.pagos.store'), [
            'cuenta_bancaria_id' => $cuenta->id,
            'metodo' => 'pago_movil',
            'banco_origen_codigo' => '0108',
            'referencia' => '00123456',
            'monto_ves' => '1086,43',
            'fecha_pago' => fechaHoyCaracas(),
            'telefono_origen' => '04149998877',
            'auto_aplicar_deudas' => 'false',
            'comprobante' => pngMinimo(),
        ])
            ->assertCreated()
            ->assertJsonPath('data.estado', 'pendiente')
            ->assertJsonPath('data.banco_origen_nombre', 'BBVA Provincial')
            ->assertJsonPath('data.monto_ves', '1086.43')
            ->assertJsonPath('data.auto_aplicar_deudas', false)
            ->assertJsonPath('data.tiene_comprobante', true);

        $pagoId = $res->json('data.id');

        comoUsuario($rep)->postJson(route('auth.relogin'))
            ->assertOk()
            ->assertJsonPath('user.tiene_finanzas', true);

        $comp = comoUsuario($rep)->get(route('mis-finanzas.pagos.comprobante', $pagoId))
            ->assertOk();
        expect($comp->headers->get('x-content-type-options'))->toBe('nosniff')
            ->and($comp->headers->get('content-disposition'))->toContain('inline');
    });

    test('auto-concilia de inmediato al reportar si ya existe un movimiento coincidente', function () {
        $rep = usuarioCon(Role::Representante);
        $admin = usuarioCon(Permission::FinanzasDeudaCreate);
        $cuenta = crearCuentaActiva();
        $hoy = fechaHoyCaracas();

        TasaCambio::query()->create([
            'moneda_origen' => 'USD',
            'tasa_x10000' => 543215,
            'fecha_valor' => $hoy,
            'origen' => OrigenTasaCambio::Manual,
        ]);

        $conciliacion = ConciliacionBancaria::query()->create([
            'cuenta_bancaria_id' => $cuenta->id,
            'formato' => FormatoEstadoCuenta::Bicentenario,
            'archivo_nombre' => 'estado.csv',
            'archivo_ruta' => 'finanzas/estados-cuenta/estado.csv',
            'archivo_hash' => str_repeat('b', 64),
            'estado' => EstadoConciliacion::Completado,
        ]);
        MovimientoBancario::query()->create([
            'cuenta_bancaria_id' => $cuenta->id,
            'conciliacion_id' => $conciliacion->id,
            'fecha_movimiento' => $hoy,
            'referencia' => '29374638',
            'referencia_normalizada' => '29374638',
            'referencia_secundaria' => '283745859',
            'referencia_secundaria_normalizada' => '283745859',
            'banco_origen_codigo' => '0108',
            'monto_ves_centavos' => 108643,
            'hash_deduplicacion' => hash('sha256', 'auto-conc-1'),
            'estado' => EstadoMovimientoBancario::Disponible,
        ]);

        $deuda = Deuda::query()->create([
            'representante_id' => $rep->id,
            'tipo' => TipoConcepto::Mensualidad,
            'descripcion' => 'Mensualidad actual',
            'mes_correspondiente' => substr($hoy, 0, 7),
            'moneda' => Moneda::Usd,
            'monto_original_centavos' => 2000,
            'descuento_centavos' => 0,
            'monto_centavos' => 2000,
            'pagado_centavos' => 0,
            'estado' => EstadoDeuda::Pendiente,
            'fecha_emision' => $hoy,
            'fecha_vencimiento' => $hoy,
            'creada_por' => $admin->id,
        ]);

        comoUsuario($rep)->postJson(route('mis-finanzas.pagos.store'), [
            'cuenta_bancaria_id' => $cuenta->id,
            'metodo' => 'pago_movil',
            'banco_origen_codigo' => '0108',
            'referencia' => '283745859',
            'monto_ves' => '1086.43',
            'fecha_pago' => $hoy,
            'auto_aplicar_deudas' => true,
        ])
            ->assertCreated()
            ->assertJsonPath('data.estado', 'verificado')
            ->assertJsonPath('data.tipo_verificacion', 'automatica')
            ->assertJsonPath('data.monto_usd_acreditado', '20.00');

        expect($deuda->fresh()->estado)->toBe(EstadoDeuda::Pagada)
            ->and(Monedero::where('user_id', $rep->id)->first()->saldo_centavos)->toBe(0);
    });
});

describe('validaciones, duplicados, pertenencia y cancelación', function () {
    test('valida cuenta inactiva, método no admitido, fecha futura, MIME inválido y duplicados', function () {
        $rep = usuarioCon(Role::Representante);
        $inactiva = crearCuentaActiva(['activa' => false]);
        $soloTransf = crearCuentaActiva(['acepta_pago_movil' => false]);
        $hoy = fechaHoyCaracas();
        $manana = CarbonImmutable::parse($hoy)->addDay()->toDateString();

        comoUsuario($rep)->postJson(route('mis-finanzas.pagos.store'), [
            'cuenta_bancaria_id' => $inactiva->id,
            'metodo' => 'transferencia',
            'banco_origen_codigo' => '0102',
            'referencia' => '123456',
            'monto_ves' => '100.00',
            'fecha_pago' => $hoy,
        ])->assertUnprocessable()->assertJsonValidationErrors(['cuenta_bancaria_id']);

        comoUsuario($rep)->postJson(route('mis-finanzas.pagos.store'), [
            'cuenta_bancaria_id' => $soloTransf->id,
            'metodo' => 'pago_movil',
            'banco_origen_codigo' => '0102',
            'referencia' => '123456',
            'monto_ves' => '100.00',
            'fecha_pago' => $hoy,
        ])->assertUnprocessable()->assertJsonValidationErrors(['metodo']);

        comoUsuario($rep)->postJson(route('mis-finanzas.pagos.store'), [
            'cuenta_bancaria_id' => $soloTransf->id,
            'metodo' => 'transferencia',
            'referencia' => '123456',
            'monto_ves' => '100.00',
            'fecha_pago' => $hoy,
        ])->assertUnprocessable()->assertJsonValidationErrors(['banco_origen_codigo']);

        comoUsuario($rep)->postJson(route('mis-finanzas.pagos.store'), [
            'cuenta_bancaria_id' => $soloTransf->id,
            'metodo' => 'transferencia',
            'banco_origen_codigo' => '9999',
            'referencia' => '123456',
            'monto_ves' => '100.00',
            'fecha_pago' => $hoy,
        ])->assertUnprocessable()->assertJsonValidationErrors(['banco_origen_codigo']);

        comoUsuario($rep)->post(route('mis-finanzas.pagos.store'), [
            'cuenta_bancaria_id' => $soloTransf->id,
            'metodo' => 'transferencia',
            'banco_origen_codigo' => '0102',
            'referencia' => '12345',
            'monto_ves' => '100.00',
            'fecha_pago' => $hoy,
        ], ['Accept' => 'application/json'])->assertUnprocessable()->assertJsonValidationErrors(['referencia']);

        comoUsuario($rep)->post(route('mis-finanzas.pagos.store'), [
            'cuenta_bancaria_id' => $soloTransf->id,
            'metodo' => 'transferencia',
            'banco_origen_codigo' => '0102',
            'referencia' => '123456',
            'monto_ves' => '100.00',
            'fecha_pago' => $manana,
            'comprobante' => UploadedFile::fake()->createWithContent('malo.txt', 'hola mundo'),
        ], ['Accept' => 'application/json'])->assertUnprocessable()->assertJsonValidationErrors(['fecha_pago', 'comprobante']);

        $primero = comoUsuario($rep)->postJson(route('mis-finanzas.pagos.store'), [
            'cuenta_bancaria_id' => $soloTransf->id,
            'metodo' => 'transferencia',
            'banco_origen_codigo' => '0102',
            'referencia' => '00998877',
            'monto_ves' => '250.00',
            'fecha_pago' => $hoy,
        ])->assertCreated()->json('data.id');

        comoUsuario($rep)->postJson(route('mis-finanzas.pagos.store'), [
            'cuenta_bancaria_id' => $soloTransf->id,
            'metodo' => 'transferencia',
            'banco_origen_codigo' => '0102',
            'referencia' => '998877',
            'monto_ves' => '250.00',
            'fecha_pago' => $hoy,
        ])->assertUnprocessable()->assertJsonValidationErrors(['referencia']);

        // Tras cancelar, sí permite volver a reportar
        comoUsuario($rep)->postJson(route('mis-finanzas.pagos.cancelar', $primero))
            ->assertOk()
            ->assertJsonPath('data.estado', 'cancelado');

        comoUsuario($rep)->postJson(route('mis-finanzas.pagos.store'), [
            'cuenta_bancaria_id' => $soloTransf->id,
            'metodo' => 'transferencia',
            'banco_origen_codigo' => '0102',
            'referencia' => '998877',
            'monto_ves' => '250.00',
            'fecha_pago' => $hoy,
        ])->assertCreated();
    });

    test('responde 404 ante comprobantes o cancelación de pagos ajenos y 422 si ya está verificado', function () {
        Storage::fake('local');
        $rep1 = usuarioCon(Role::Representante);
        $rep2 = usuarioCon(Role::Representante);
        $cuenta = crearCuentaActiva();
        $hoy = fechaHoyCaracas();

        $pagoId = comoUsuario($rep1)->post(route('mis-finanzas.pagos.store'), [
            'cuenta_bancaria_id' => $cuenta->id,
            'metodo' => 'transferencia',
            'banco_origen_codigo' => '0102',
            'referencia' => '7654321',
            'monto_ves' => '300.00',
            'fecha_pago' => $hoy,
            'comprobante' => pngMinimo(),
        ])->assertCreated()->json('data.id');

        comoUsuario($rep2)->getJson(route('mis-finanzas.pagos.index'))
            ->assertOk()
            ->assertJsonCount(0, 'data');

        comoUsuario($rep2)->getJson(route('mis-finanzas.pagos.comprobante', $pagoId))->assertNotFound();
        comoUsuario($rep2)->postJson(route('mis-finanzas.pagos.cancelar', $pagoId))->assertNotFound();

        PagoReportado::query()->whereKey($pagoId)->update(['estado' => EstadoPagoReportado::Verificado->value]);
        comoUsuario($rep1)->postJson(route('mis-finanzas.pagos.cancelar', $pagoId))->assertUnprocessable();
    });
});
