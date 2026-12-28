<?php

use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\OrigenTasaCambio;
use App\Enums\Finanzas\TipoConcepto;
use App\Enums\Permission;
use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\TasaCambio;
use App\Models\Usuarios\Estudiante;

describe('permisos y bandera tiene_finanzas', function () {
    test('sin permisos de mis-finanzas responden 403', function () {
        $profesor = usuarioCon(Role::Profesor);

        comoUsuario($profesor)->getJson(route('mis-finanzas.resumen'))->assertForbidden();
        comoUsuario($profesor)->getJson(route('mis-finanzas.deudas.index'))->assertForbidden();
        comoUsuario($profesor)->postJson(route('mis-finanzas.deudas.pagar', 1), ['monto' => '10.00'])->assertForbidden();
        comoUsuario($profesor)->getJson(route('mis-finanzas.movimientos.index'))->assertForbidden();
        comoUsuario($profesor)->getJson(route('mis-finanzas.transferencias.destinatario', ['identificador' => '123']))->assertForbidden();
        comoUsuario($profesor)->postJson(route('mis-finanzas.transferencias.store'), [])->assertForbidden();
    });

    test('tiene_finanzas es true con estudiante, deuda o monedero y false sin actividad', function () {
        $rep = usuarioCon(Role::Representante);
        comoUsuario($rep)->postJson(route('auth.relogin'))->assertOk()->assertJsonPath('user.tiene_finanzas', false);

        $est = Estudiante::factory()->create();
        $est->representantes()->attach($rep->id, ['parentesco' => Parentesco::Madre->value, 'principal' => true]);
        comoUsuario($rep)->postJson(route('auth.relogin'))->assertOk()->assertJsonPath('user.tiene_finanzas', true);

        $soloMonedero = usuarioCon(Role::Representante);
        Monedero::query()->create(['user_id' => $soloMonedero->id, 'moneda' => Moneda::Usd, 'saldo_centavos' => 500]);
        comoUsuario($soloMonedero)->postJson(route('auth.relogin'))->assertOk()->assertJsonPath('user.tiene_finanzas', true);
    });
});

describe('autoservicio de deudas y monedero', function () {
    test('consulta resumen, solo deudas propias, paga con monedero y devuelve 404 ante deuda ajena', function () {
        TasaCambio::create([
            'moneda_origen' => 'USD',
            'tasa_x10000' => 500000,
            'fecha_valor' => '2026-12-18',
            'origen' => OrigenTasaCambio::BcvAuto,
        ]);

        $admin = usuarioCon(Permission::FinanzasMonederoUpdate);
        $rep = usuarioCon(Role::Representante);
        $otro = usuarioCon(Role::Representante);

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $rep->id), [
            'direccion' => 'credito',
            'monto' => '30.00',
            'descripcion' => 'Recarga inicial',
        ])->assertCreated();

        $propia = Deuda::query()->create([
            'representante_id' => $rep->id,
            'tipo' => TipoConcepto::Mensualidad,
            'descripcion' => 'Mensualidad Propia',
            'mes_correspondiente' => '2026-12',
            'moneda' => Moneda::Usd,
            'monto_original_centavos' => 2000,
            'monto_centavos' => 2000,
            'estado' => EstadoDeuda::Pendiente,
            'fecha_emision' => '2026-12-01',
            'fecha_vencimiento' => '2026-12-30',
        ]);
        $ajena = Deuda::query()->create([
            'representante_id' => $otro->id,
            'tipo' => TipoConcepto::Mensualidad,
            'descripcion' => 'Mensualidad Ajena',
            'mes_correspondiente' => '2026-12',
            'moneda' => Moneda::Usd,
            'monto_original_centavos' => 2000,
            'monto_centavos' => 2000,
            'estado' => EstadoDeuda::Pendiente,
            'fecha_emision' => '2026-12-01',
            'fecha_vencimiento' => '2026-12-30',
        ]);

        comoUsuario($rep)->getJson(route('mis-finanzas.resumen'))
            ->assertOk()
            ->assertJsonPath('data.saldo', '30.00')
            ->assertJsonPath('data.equivalente_ves', '1500.00')
            ->assertJsonPath('data.pendiente_usd', '20.00')
            ->assertJsonPath('data.permitir_transferencia_monedero', false)
            ->assertJsonPath('data.estudiantes', []);

        comoUsuario($rep)->getJson(route('mis-finanzas.deudas.index', ['estado' => 'abiertas']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $propia->id);

        comoUsuario($rep)->postJson(route('mis-finanzas.deudas.pagar', $ajena->id), ['monto' => '20.00'])->assertNotFound();

        comoUsuario($rep)->postJson(route('mis-finanzas.deudas.pagar', $propia->id), ['monto' => '20.00'])
            ->assertCreated()
            ->assertJsonPath('data.deuda.estado', EstadoDeuda::Pagada->value);

        comoUsuario($rep)->getJson(route('mis-finanzas.deudas.index', ['estado' => 'cerradas']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $propia->id);

        comoUsuario($rep)->getJson(route('mis-finanzas.movimientos.index'))
            ->assertOk()
            ->assertJsonCount(2, 'data');

        expect(Monedero::where('user_id', $rep->id)->value('saldo_centavos'))->toBe(1000);
    });
});

describe('transferencias en autoservicio', function () {
    test('deshabilitadas por defecto (403); al habilitarse exigen username exacto y transfieren saldo', function () {
        $admin = usuarioCon(Permission::FinanzasMonederoUpdate);
        $origen = usuarioCon(Role::Representante);
        $destino = usuarioCon(Role::Representante);
        $destino->update(['username' => 'V-29111222', 'name' => 'Elena Mora']);

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $origen->id), [
            'direccion' => 'credito',
            'monto' => '50.00',
            'descripcion' => 'Saldo',
        ])->assertCreated();

        comoUsuario($origen)->getJson(route('mis-finanzas.transferencias.destinatario', ['identificador' => 'V-29111222']))
            ->assertForbidden();
        comoUsuario($origen)->postJson(route('mis-finanzas.transferencias.store'), [
            'destino_user_id' => $destino->id,
            'monto' => '10.00',
        ])->assertForbidden();

        ConfiguracionFinanzas::actual()->update(['permitir_transferencia_monedero' => true]);

        // No admite búsqueda parcial ni auto-búsqueda
        comoUsuario($origen)->getJson(route('mis-finanzas.transferencias.destinatario', ['identificador' => 'V-291']))->assertNotFound();
        comoUsuario($origen)->getJson(route('mis-finanzas.transferencias.destinatario', ['identificador' => $origen->username]))->assertNotFound();

        comoUsuario($origen)->getJson(route('mis-finanzas.transferencias.destinatario', ['identificador' => 'V-29111222']))
            ->assertOk()
            ->assertJsonPath('data.id', $destino->id)
            ->assertJsonPath('data.name', 'Elena Mora');

        comoUsuario($origen)->postJson(route('mis-finanzas.transferencias.store'), [
            'destino_user_id' => $destino->id,
            'monto' => '18.50',
            'descripcion' => 'Aporte hermano',
        ])
            ->assertCreated()
            ->assertJsonPath('data.saldo', '31.50');

        expect(Monedero::where('user_id', $destino->id)->value('saldo_centavos'))->toBe(1850);
    });
});
