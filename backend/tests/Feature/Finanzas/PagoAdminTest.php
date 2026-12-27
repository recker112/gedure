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
use App\Models\Finanzas\ConciliacionBancaria;
use App\Models\Finanzas\CuentaBancaria;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\MovimientoBancario;
use App\Models\Finanzas\PagoReportado;
use App\Models\Finanzas\TasaCambio;
use App\Models\Usuarios\Actividad;
use Illuminate\Support\Facades\Storage;

function crearContextoPagoAdmin(): array
{
    $cuenta = CuentaBancaria::query()->create([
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

    $conciliacion = ConciliacionBancaria::query()->create([
        'cuenta_bancaria_id' => $cuenta->id,
        'formato' => FormatoEstadoCuenta::Bicentenario,
        'archivo_nombre' => 'estado.csv',
        'archivo_ruta' => 'finanzas/estados-cuenta/2026/11/estado.csv',
        'archivo_hash' => str_repeat('a', 64),
        'estado' => EstadoConciliacion::Completado,
    ]);

    return [$cuenta, $conciliacion];
}

function crearMov(CuentaBancaria $cuenta, ConciliacionBancaria $conciliacion, array $overrides = []): MovimientoBancario
{
    static $seq = 1;
    $seq++;

    return MovimientoBancario::query()->create([
        'cuenta_bancaria_id' => $cuenta->id,
        'conciliacion_id' => $conciliacion->id,
        'fecha_movimiento' => '2026-11-18',
        'referencia' => "REF{$seq}",
        'referencia_normalizada' => "REF{$seq}",
        'monto_ves_centavos' => 108643,
        'hash_deduplicacion' => hash('sha256', "mov-{$seq}-".uniqid()),
        'estado' => EstadoMovimientoBancario::Disponible,
        ...$overrides,
    ]);
}

function crearPago(CuentaBancaria $cuenta, int $repId, array $overrides = []): PagoReportado
{
    static $seq = 1;
    $seq++;

    return PagoReportado::query()->create([
        'representante_id' => $repId,
        'cuenta_bancaria_id' => $cuenta->id,
        'metodo' => MetodoPago::PagoMovil,
        'banco_origen_codigo' => '0108',
        'banco_origen_nombre' => 'BBVA Provincial',
        'referencia' => "283745{$seq}",
        'referencia_normalizada' => "283745{$seq}",
        'monto_ves_centavos' => 108643,
        'fecha_pago' => '2026-11-18',
        'auto_aplicar_deudas' => false,
        'estado' => EstadoPagoReportado::Pendiente,
        ...$overrides,
    ]);
}

describe('permisos de pagos y movimientos', function () {
    test('valida 403 sin permisos y solo lectura con finanzas.pago.show', function () {
        $rep = usuarioCon(Role::Representante);
        $lector = usuarioCon(Permission::FinanzasPagoShow);

        comoUsuario($rep)->getJson(route('finanzas.pagos.index'))->assertForbidden();
        comoUsuario($rep)->getJson(route('finanzas.movimientos-bancarios.index'))->assertForbidden();

        comoUsuario($lector)->getJson(route('finanzas.pagos.index'))->assertOk();
        comoUsuario($lector)->getJson(route('finanzas.movimientos-bancarios.index'))->assertOk();
        comoUsuario($lector)->postJson(route('finanzas.pagos.aprobar', 1), [])->assertForbidden();
        comoUsuario($lector)->postJson(route('finanzas.pagos.rechazar', 1), [])->assertForbidden();
        comoUsuario($lector)->postJson(route('finanzas.conciliaciones.reconciliar'), [])->assertForbidden();
        comoUsuario($lector)->postJson(route('finanzas.movimientos-bancarios.ignorar', 1), [])->assertForbidden();
        comoUsuario($lector)->postJson(route('finanzas.movimientos-bancarios.restaurar', 1), [])->assertForbidden();
    });
});

describe('listado, detalle con sugerencias y comprobante privado', function () {
    test('lista pagos con filtro por_revisar y resumen agregado por estado', function () {
        [$cuenta] = crearContextoPagoAdmin();
        $rep = usuarioCon(Role::Representante);
        $admin = usuarioCon(Permission::FinanzasPagoShow);

        crearPago($cuenta, $rep->id, ['estado' => EstadoPagoReportado::Pendiente, 'referencia' => '111111', 'referencia_normalizada' => '111111']);
        crearPago($cuenta, $rep->id, ['estado' => EstadoPagoReportado::EnRevision, 'referencia' => '222222', 'referencia_normalizada' => '222222']);
        crearPago($cuenta, $rep->id, ['estado' => EstadoPagoReportado::Verificado, 'referencia' => '333333', 'referencia_normalizada' => '333333']);
        crearPago($cuenta, $rep->id, ['estado' => EstadoPagoReportado::Rechazado, 'referencia' => '444444', 'referencia_normalizada' => '444444']);

        comoUsuario($admin)->getJson(route('finanzas.pagos.index', ['estado' => 'por_revisar']))
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('resumen.pendiente', 1)
            ->assertJsonPath('resumen.en_revision', 1)
            ->assertJsonPath('resumen.verificado', 1)
            ->assertJsonPath('resumen.rechazado', 1)
            ->assertJsonPath('resumen.cancelado', 0);

        comoUsuario($admin)->getJson(route('finanzas.pagos.index', ['search' => '333333']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.referencia', '333333');
    });

    test('muestra detalle con candidatos sugeridos y tasa BCV vigente para la fecha', function () {
        [$cuenta, $conciliacion] = crearContextoPagoAdmin();
        $rep = usuarioCon(Role::Representante);
        $admin = usuarioCon(Permission::FinanzasPagoShow);

        TasaCambio::query()->create([
            'moneda_origen' => 'USD',
            'tasa_x10000' => 543215,
            'fecha_valor' => '2026-11-17',
            'origen' => OrigenTasaCambio::Manual,
        ]);

        $pago = crearPago($cuenta, $rep->id, [
            'referencia' => '283745859',
            'referencia_normalizada' => '283745859',
            'estado' => EstadoPagoReportado::EnRevision,
        ]);

        $movExacto = crearMov($cuenta, $conciliacion, [
            'referencia' => '29374638',
            'referencia_normalizada' => '29374638',
            'referencia_secundaria' => '283745859',
            'referencia_secundaria_normalizada' => '283745859',
            'banco_origen_codigo' => '0108',
        ]);
        $movMismoMonto = crearMov($cuenta, $conciliacion, [
            'fecha_movimiento' => '2026-11-20',
            'referencia' => '99999999',
            'referencia_normalizada' => '99999999',
        ]);

        comoUsuario($admin)->getJson(route('finanzas.pagos.show', $pago->id))
            ->assertOk()
            ->assertJsonPath('data.id', $pago->id)
            ->assertJsonPath('tasa_sugerida.tasa_x10000', 543215)
            ->assertJsonCount(2, 'candidatos')
            ->assertJsonPath('candidatos.0.id', $movExacto->id)
            ->assertJsonPath('candidatos.1.id', $movMismoMonto->id);
    });

    test('sirve comprobante privado inline y como descarga y responde 404 si no existe', function () {
        Storage::fake('local');
        [$cuenta] = crearContextoPagoAdmin();
        $rep = usuarioCon(Role::Representante);
        $admin = usuarioCon(Permission::FinanzasPagoShow);

        Storage::disk('local')->put('finanzas/comprobantes/2026/11/recibo.png', 'png-bytes');
        $conComprobante = crearPago($cuenta, $rep->id, [
            'comprobante_ruta' => 'finanzas/comprobantes/2026/11/recibo.png',
            'comprobante_nombre' => 'recibo.png',
            'comprobante_mime' => 'image/png',
        ]);
        $sinComprobante = crearPago($cuenta, $rep->id);

        $inline = comoUsuario($admin)->get(route('finanzas.pagos.comprobante', $conComprobante->id))
            ->assertOk();
        expect($inline->headers->get('x-content-type-options'))->toBe('nosniff')
            ->and($inline->headers->get('content-disposition'))->toContain('inline');

        $download = comoUsuario($admin)->get(route('finanzas.pagos.comprobante', ['id' => $conComprobante->id, 'download' => 1]))
            ->assertOk();
        expect($download->headers->get('content-disposition'))->toContain('attachment');

        comoUsuario($admin)->getJson(route('finanzas.pagos.comprobante', $sinComprobante->id))
            ->assertNotFound();
    });
});

describe('aprobación manual, rechazo y re-conciliación', function () {
    test('aprueba vinculando movimiento sin auto-cobro y exige observación cuando no vincula movimiento', function () {
        [$cuenta, $conciliacion] = crearContextoPagoAdmin();
        $rep = usuarioCon(Role::Representante);
        $admin = usuarioCon(Permission::FinanzasPagoVerificar, Permission::FinanzasDeudaCreate);

        TasaCambio::query()->create([
            'moneda_origen' => 'USD',
            'tasa_x10000' => 543215,
            'fecha_valor' => '2026-11-18',
            'origen' => OrigenTasaCambio::Manual,
        ]);

        $mov = crearMov($cuenta, $conciliacion);
        $pago1 = crearPago($cuenta, $rep->id, ['auto_aplicar_deudas' => true]);

        comoUsuario($admin)->postJson(route('finanzas.pagos.aprobar', $pago1->id), [
            'movimiento_bancario_id' => $mov->id,
            'auto_aplicar_deudas' => false,
        ])
            ->assertOk()
            ->assertJsonPath('data.estado', 'verificado')
            ->assertJsonPath('data.tipo_verificacion', 'manual')
            ->assertJsonPath('data.monto_usd_acreditado', '20.00');

        expect($mov->fresh()->estado)->toBe(EstadoMovimientoBancario::Conciliado)
            ->and(Monedero::where('user_id', $rep->id)->first()->saldo_centavos)->toBe(2000)
            ->and(Actividad::where('tipo', TipoActividad::PagoVerificado)->count())->toBe(1);

        // Sin movimiento exige observación
        $deuda = Deuda::query()->create([
            'representante_id' => $rep->id,
            'tipo' => TipoConcepto::Mensualidad,
            'descripcion' => 'Mensualidad Nov',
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

        $pago2 = crearPago($cuenta, $rep->id);
        comoUsuario($admin)->postJson(route('finanzas.pagos.aprobar', $pago2->id), [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['observacion']);

        comoUsuario($admin)->postJson(route('finanzas.pagos.aprobar', $pago2->id), [
            'observacion' => 'Verificado en banca en línea',
            'tasa_bcv' => '54,3215',
            'auto_aplicar_deudas' => true,
        ])
            ->assertOk()
            ->assertJsonPath('data.estado', 'verificado');

        expect($deuda->fresh()->estado)->toBe(EstadoDeuda::Pagada);

        // No permite re-aprobar ni reutilizar movimiento conciliado
        comoUsuario($admin)->postJson(route('finanzas.pagos.aprobar', $pago2->id), [
            'observacion' => 'Doble aprobación',
        ])->assertUnprocessable();

        $pago3 = crearPago($cuenta, $rep->id);
        comoUsuario($admin)->postJson(route('finanzas.pagos.aprobar', $pago3->id), [
            'movimiento_bancario_id' => $mov->id,
        ])->assertUnprocessable()->assertJsonValidationErrors(['movimiento_bancario_id']);
    });

    test('rechaza un pago con motivo obligatorio y registra bitácora', function () {
        [$cuenta] = crearContextoPagoAdmin();
        $rep = usuarioCon(Role::Representante);
        $admin = usuarioCon(Permission::FinanzasPagoVerificar);

        $pago = crearPago($cuenta, $rep->id);

        comoUsuario($admin)->postJson(route('finanzas.pagos.rechazar', $pago->id), [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['motivo_rechazo']);

        comoUsuario($admin)->postJson(route('finanzas.pagos.rechazar', $pago->id), [
            'motivo_rechazo' => 'Referencia inexistente en estado de cuenta.',
        ])
            ->assertOk()
            ->assertJsonPath('data.estado', 'rechazado')
            ->assertJsonPath('data.motivo_rechazo', 'Referencia inexistente en estado de cuenta.');

        expect(Actividad::where('tipo', TipoActividad::PagoRechazado)->count())->toBe(1);

        comoUsuario($admin)->postJson(route('finanzas.pagos.rechazar', $pago->id), [
            'motivo_rechazo' => 'Otro intento',
        ])->assertUnprocessable();
    });

    test('re-concilia pagos en revisión una vez registrada la tasa BCV faltante', function () {
        [$cuenta, $conciliacion] = crearContextoPagoAdmin();
        $rep = usuarioCon(Role::Representante);
        $admin = usuarioCon(Permission::FinanzasPagoVerificar);

        crearMov($cuenta, $conciliacion, [
            'fecha_movimiento' => '2026-11-18',
            'referencia' => '44556677',
            'referencia_normalizada' => '44556677',
            'banco_origen_codigo' => '0108',
        ]);
        $pago = crearPago($cuenta, $rep->id, [
            'referencia' => '44556677',
            'referencia_normalizada' => '44556677',
            'estado' => EstadoPagoReportado::EnRevision,
            'motivo_revision' => 'Faltaba tasa BCV',
        ]);

        TasaCambio::query()->create([
            'moneda_origen' => 'USD',
            'tasa_x10000' => 543215,
            'fecha_valor' => '2026-11-18',
            'origen' => OrigenTasaCambio::Manual,
        ]);

        comoUsuario($admin)->postJson(route('finanzas.conciliaciones.reconciliar'))
            ->assertOk()
            ->assertJsonPath('data.conciliados', 1)
            ->assertJsonPath('data.ambiguos', 0);

        expect($pago->fresh()->estado)->toBe(EstadoPagoReportado::Verificado)
            ->and($pago->fresh()->tipo_verificacion)->toBe(TipoVerificacionPago::Automatica);
    });
});

describe('movimientos bancarios', function () {
    test('lista, ignora con motivo, restaura e impide ignorar un movimiento conciliado', function () {
        [$cuenta, $conciliacion] = crearContextoPagoAdmin();
        $admin = usuarioCon(Permission::FinanzasPagoShow, Permission::FinanzasPagoVerificar);

        $disponible = crearMov($cuenta, $conciliacion, ['descripcion' => 'Depósito personal no escolar']);
        $conciliado = crearMov($cuenta, $conciliacion, ['estado' => EstadoMovimientoBancario::Conciliado]);

        comoUsuario($admin)->getJson(route('finanzas.movimientos-bancarios.index', ['estado' => 'disponible', 'search' => 'personal']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $disponible->id);

        comoUsuario($admin)->postJson(route('finanzas.movimientos-bancarios.ignorar', $disponible->id), [
            'motivo_ignorado' => 'Reintegro ajeno al plantel',
        ])
            ->assertOk()
            ->assertJsonPath('data.estado', 'ignorado')
            ->assertJsonPath('data.motivo_ignorado', 'Reintegro ajeno al plantel');

        comoUsuario($admin)->postJson(route('finanzas.movimientos-bancarios.restaurar', $disponible->id))
            ->assertOk()
            ->assertJsonPath('data.estado', 'disponible')
            ->assertJsonPath('data.motivo_ignorado', null);

        comoUsuario($admin)->postJson(route('finanzas.movimientos-bancarios.ignorar', $conciliado->id), [
            'motivo_ignorado' => 'No debería poder ignorarse',
        ])->assertUnprocessable();
    });
});
