<?php

use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\OrigenAbono;
use App\Enums\Finanzas\OrigenTasaCambio;
use App\Enums\Finanzas\TipoConcepto;
use App\Enums\Finanzas\TipoMovimientoMonedero;
use App\Enums\Permission;
use App\Enums\Role;
use App\Enums\Usuarios\TipoActividad;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\DeudaAbono;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\MonederoMovimiento;
use App\Models\Finanzas\TasaCambio;
use App\Models\User;
use App\Models\Usuarios\Actividad;

describe('permisos', function () {
    test('sin permisos de monedero responden 403', function () {
        $rep = usuarioCon(Role::Representante);

        comoUsuario($rep)->getJson(route('finanzas.monederos.index'))->assertForbidden();
        comoUsuario($rep)->getJson(route('finanzas.monederos.show', $rep->id))->assertForbidden();
        comoUsuario($rep)->postJson(route('finanzas.monederos.ajuste', $rep->id), [])->assertForbidden();
        comoUsuario($rep)->postJson(route('finanzas.monederos.transferir'), [])->assertForbidden();
    });

    test('finanzas.monedero.show permite leer pero no ajustar ni transferir', function () {
        $lector = usuarioCon(Permission::FinanzasMonederoShow);

        comoUsuario($lector)->getJson(route('finanzas.monederos.index'))->assertOk();
        comoUsuario($lector)->getJson(route('finanzas.monederos.show', $lector->id))->assertOk();
        comoUsuario($lector)->postJson(route('finanzas.monederos.ajuste', $lector->id), [])->assertForbidden();
        comoUsuario($lector)->postJson(route('finanzas.monederos.transferir'), [])->assertForbidden();
    });
});

describe('listado y detalle', function () {
    test('lista cuentas filtrando por búsqueda y con_saldo sin crear monederos en GET', function () {
        $admin = usuarioCon(Permission::FinanzasMonederoShow, Permission::FinanzasMonederoUpdate);
        $ana = User::factory()->create(['name' => 'Ana Pérez', 'username' => '15000001']);
        $luis = User::factory()->create(['name' => 'Luis Gómez', 'username' => '15000002']);

        comoUsuario($admin)->getJson(route('finanzas.monederos.show', $luis->id))
            ->assertOk()
            ->assertJsonPath('data.cuenta.saldo_centavos', 0)
            ->assertJsonPath('data.movimientos', []);
        expect(Monedero::where('user_id', $luis->id)->exists())->toBeFalse();

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $ana->id), [
            'direccion' => 'credito',
            'monto' => '45.50',
            'descripcion' => 'Abono inicial',
        ])->assertCreated();

        comoUsuario($admin)->getJson(route('finanzas.monederos.index', ['con_saldo' => 'true']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.user_id', $ana->id)
            ->assertJsonPath('data.0.saldo', '45.50');

        comoUsuario($admin)->getJson(route('finanzas.monederos.index', ['search' => '15000002']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.user_id', $luis->id);

        comoUsuario($admin)->getJson(route('finanzas.monederos.show', 99999))->assertNotFound();
    });
});

describe('ajustes manuales', function () {
    test('acredita en VES guardando snapshot de moneda, monto recibido y tasa BCV del día', function () {
        TasaCambio::create([
            'moneda_origen' => 'USD',
            'tasa_x10000' => 543215,
            'fecha_valor' => '2026-12-18',
            'origen' => OrigenTasaCambio::BcvAuto,
        ]);

        $admin = usuarioCon(Permission::FinanzasMonederoUpdate);
        $rep = User::factory()->create();

        // 6518.58 Bs / 54.3215 = 120.00 USD exactos
        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $rep->id), [
            'direccion' => 'credito',
            'moneda_recibida' => 'VES',
            'monto_recibido' => '6518,58',
            'descripcion' => 'Pago adelantado 6 mensualidades',
            'referencia' => 'REF-001',
        ])
            ->assertCreated()
            ->assertJsonPath('data.saldo_centavos', 12000)
            ->assertJsonPath('data.saldo', '120.00')
            ->assertJsonPath('data.movimiento.moneda_recibida', 'VES')
            ->assertJsonPath('data.movimiento.monto_recibido_centavos', 651858)
            ->assertJsonPath('data.movimiento.monto_recibido', '6518.58')
            ->assertJsonPath('data.movimiento.tasa_bcv_x10000', 543215)
            ->assertJsonPath('data.movimiento.tasa_bcv', '54.3215');

        expect(Actividad::where('user_id', $rep->id)->where('tipo', TipoActividad::MonederoAjustado)->count())->toBe(1);
    });

    test('rechaza crédito en VES sin tasa BCV y débito con saldo insuficiente', function () {
        $admin = usuarioCon(Permission::FinanzasMonederoUpdate);
        $rep = User::factory()->create();

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $rep->id), [
            'direccion' => 'credito',
            'moneda_recibida' => 'VES',
            'monto_recibido' => '500.00',
            'descripcion' => 'Sin tasa',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['tasa_bcv']);

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $rep->id), [
            'direccion' => 'debito',
            'monto' => '10.00',
            'descripcion' => 'Descuento sin saldo',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['monto']);

        expect(Monedero::where('user_id', $rep->id)->value('saldo_centavos'))->toBe(0);
    });

    test('permite débito manual válido dejando registro en bitácora', function () {
        $admin = usuarioCon(Permission::FinanzasMonederoUpdate);
        $rep = User::factory()->create();

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $rep->id), [
            'direccion' => 'credito',
            'monto' => '50.00',
            'descripcion' => 'Recarga inicial',
        ])->assertCreated();

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $rep->id), [
            'direccion' => 'debito',
            'monto' => '15.25',
            'descripcion' => 'Ajuste administrativo',
        ])
            ->assertCreated()
            ->assertJsonPath('data.saldo', '34.75')
            ->assertJsonPath('data.movimiento.tipo', TipoMovimientoMonedero::DebitoManual->value);

        expect(Actividad::where('user_id', $rep->id)->where('tipo', TipoActividad::MonederoAjustado)->count())->toBe(2);
    });

    test('auto_aplicar_deudas salda la más antigua, abona la siguiente y conserva excedente', function () {
        $admin = usuarioCon(Permission::FinanzasMonederoUpdate);
        $rep = User::factory()->create();

        $d1 = Deuda::create([
            'representante_id' => $rep->id,
            'tipo' => TipoConcepto::Mensualidad,
            'descripcion' => 'Octubre',
            'mes_correspondiente' => '2026-10',
            'moneda' => Moneda::Usd,
            'monto_original_centavos' => 2000,
            'monto_centavos' => 2000,
            'estado' => EstadoDeuda::Pendiente,
            'fecha_emision' => '2026-10-01',
            'fecha_vencimiento' => '2026-10-05',
            'creada_por' => $admin->id,
        ]);

        $d2 = Deuda::create([
            'representante_id' => $rep->id,
            'tipo' => TipoConcepto::Mensualidad,
            'descripcion' => 'Noviembre',
            'mes_correspondiente' => '2026-11',
            'moneda' => Moneda::Usd,
            'monto_original_centavos' => 2000,
            'monto_centavos' => 2000,
            'estado' => EstadoDeuda::Pendiente,
            'fecha_emision' => '2026-11-01',
            'fecha_vencimiento' => '2026-11-05',
            'creada_por' => $admin->id,
        ]);

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $rep->id), [
            'direccion' => 'credito',
            'monto' => '35.00',
            'descripcion' => 'Recarga con cobro automático',
            'auto_aplicar_deudas' => true,
        ])
            ->assertCreated()
            ->assertJsonPath('data.saldo_centavos', 0)
            ->assertJsonPath('data.abonos_aplicados_count', 2);

        expect($d1->fresh()->estado)->toBe(EstadoDeuda::Pagada)
            ->and($d1->fresh()->pagado_centavos)->toBe(2000)
            ->and($d2->fresh()->estado)->toBe(EstadoDeuda::Parcial)
            ->and($d2->fresh()->pagado_centavos)->toBe(1500)
            ->and(DeudaAbono::where('origen', OrigenAbono::Monedero)->count())->toBe(2)
            ->and(MonederoMovimiento::where('tipo', TipoMovimientoMonedero::PagoDeuda)->count())->toBe(2);
    });
});

describe('transferencias entre cuentas', function () {
    test('transfiere saldo enlazando movimientos espejo, conservando la suma y registrando bitácora', function () {
        $admin = usuarioCon(Permission::FinanzasMonederoUpdate, Permission::FinanzasMonederoTransferir);
        $origen = User::factory()->create(['name' => 'Origen']);
        $destino = User::factory()->create(['name' => 'Destino']);

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $origen->id), [
            'direccion' => 'credito',
            'monto' => '80.00',
            'descripcion' => 'Saldo inicial',
        ])->assertCreated();

        $res = comoUsuario($admin)->postJson(route('finanzas.monederos.transferir'), [
            'origen_user_id' => $origen->id,
            'destino_user_id' => $destino->id,
            'monto' => '25.50',
            'descripcion' => 'Traspaso entre hermanos',
        ])
            ->assertCreated()
            ->assertJsonPath('data.origen_saldo', '54.50')
            ->assertJsonPath('data.destino_saldo', '25.50');

        $salidaId = $res->json('data.salida.id');
        $entradaId = $res->json('data.entrada.id');

        expect($res->json('data.salida.transferencia_par_id'))->toBe($entradaId)
            ->and($res->json('data.entrada.transferencia_par_id'))->toBe($salidaId)
            ->and(Monedero::sum('saldo_centavos'))->toBe(8000)
            ->and(Actividad::where('tipo', TipoActividad::MonederoTransferencia)->count())->toBe(2);
    });

    test('rechaza auto-transferencia, saldo insuficiente y cuentas suspendidas o dadas de baja', function () {
        $admin = usuarioCon(Permission::FinanzasMonederoUpdate, Permission::FinanzasMonederoTransferir);
        $origen = User::factory()->create();
        $suspendido = User::factory()->create();
        $suspendido->forceFill(['suspended_at' => now(), 'suspended_reason' => 'Prueba'])->save();
        $baja = User::factory()->create();
        $baja->delete();

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $origen->id), [
            'direccion' => 'credito',
            'monto' => '10.00',
            'descripcion' => 'Inicial',
        ])->assertCreated();

        comoUsuario($admin)->postJson(route('finanzas.monederos.transferir'), [
            'origen_user_id' => $origen->id,
            'destino_user_id' => $origen->id,
            'monto' => '5.00',
        ])->assertUnprocessable()->assertJsonValidationErrors(['destino_user_id']);

        comoUsuario($admin)->postJson(route('finanzas.monederos.transferir'), [
            'origen_user_id' => $origen->id,
            'destino_user_id' => $suspendido->id,
            'monto' => '5.00',
        ])->assertUnprocessable()->assertJsonValidationErrors(['destino_user_id']);

        comoUsuario($admin)->postJson(route('finanzas.monederos.transferir'), [
            'origen_user_id' => $origen->id,
            'destino_user_id' => $baja->id,
            'monto' => '5.00',
        ])->assertUnprocessable()->assertJsonValidationErrors(['destino_user_id']);

        $otro = User::factory()->create();
        comoUsuario($admin)->postJson(route('finanzas.monederos.transferir'), [
            'origen_user_id' => $origen->id,
            'destino_user_id' => $otro->id,
            'monto' => '50.00',
        ])->assertUnprocessable()->assertJsonValidationErrors(['monto']);
    });
});
