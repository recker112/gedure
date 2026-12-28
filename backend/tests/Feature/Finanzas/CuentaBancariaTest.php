<?php

use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Finanzas\CuentaBancaria;

describe('cuentas bancarias receptoras', function () {
    test('sin permisos de finanzas responde 403 en GET', function () {
        comoUsuario(usuarioCon(Role::Representante))
            ->getJson(route('finanzas.cuentas-bancarias.index'))
            ->assertForbidden();
    });

    test('permite listar cuentas con cualquiera de los 3 permisos autorizados', function (Permission $permiso) {
        comoUsuario(usuarioCon($permiso))
            ->getJson(route('finanzas.cuentas-bancarias.index'))
            ->assertOk()
            ->assertJsonPath('status', 200)
            ->assertJsonPath('data', []);
    })->with([
        Permission::FinanzasConfiguracionUpdate,
        Permission::FinanzasPagoShow,
        Permission::FinanzasConciliacionCreate,
    ]);

    test('solo finanzas.configuracion.update puede crear y editar cuentas', function () {
        $lector = usuarioCon(Permission::FinanzasPagoShow, Permission::FinanzasConciliacionCreate);

        comoUsuario($lector)->postJson(route('finanzas.cuentas-bancarias.store'), [])->assertForbidden();
        comoUsuario($lector)->putJson(route('finanzas.cuentas-bancarias.update', 1), [])->assertForbidden();
    });

    test('crea cuenta Bicentenario normalizando guiones, lista con filtros y actualiza parser_config', function () {
        $admin = usuarioCon(Permission::FinanzasConfiguracionUpdate);

        $creada = comoUsuario($admin)->postJson(route('finanzas.cuentas-bancarias.store'), [
            'banco_codigo' => '0175',
            'banco_nombre' => 'Banco Bicentenario del Pueblo (BDT)',
            'titular' => 'U.E.P. A.P.E.P. La Candelaria',
            'rif_titular' => 'J-12345678-9',
            'acepta_transferencia' => true,
            'numero_cuenta' => '0175-0001-23-0000123456',
            'tipo_cuenta' => 'corriente',
            'acepta_pago_movil' => true,
            'pago_movil_telefono' => '0414-1234567',
            'pago_movil_documento' => 'J-12345678-9',
            'parser_formato' => 'bicentenario',
            'instrucciones' => 'Enviar comprobante legible si el banco demora.',
        ])
            ->assertCreated()
            ->assertJsonPath('data.numero_cuenta', '01750001230000123456')
            ->assertJsonPath('data.parser_formato', 'bicentenario')
            ->assertJsonPath('data.activa', true);

        $id = $creada->json('data.id');

        comoUsuario($admin)->putJson(route('finanzas.cuentas-bancarias.update', $id), [
            'banco_codigo' => '0175',
            'banco_nombre' => 'Banco Bicentenario del Pueblo (BDT)',
            'titular' => 'U.E.P. A.P.E.P. La Candelaria',
            'rif_titular' => 'J-12345678-9',
            'acepta_transferencia' => true,
            'numero_cuenta' => '01750001230000123456',
            'tipo_cuenta' => 'corriente',
            'acepta_pago_movil' => false,
            'parser_formato' => 'bicentenario',
            'parser_config' => [
                'delimitador' => ';',
                'fila_encabezado' => 3,
                'codigos_credito' => ['NC', 'DEP'],
            ],
            'activa' => false,
        ])
            ->assertOk()
            ->assertJsonPath('data.activa', false)
            ->assertJsonPath('data.parser_config.delimitador', ';')
            ->assertJsonPath('data.parser_config.codigos_credito', ['NC', 'DEP']);

        expect(CuentaBancaria::count())->toBe(1);

        comoUsuario($admin)->getJson(route('finanzas.cuentas-bancarias.index', ['activa' => 'true']))
            ->assertOk()
            ->assertJsonCount(0, 'data');

        comoUsuario($admin)->getJson(route('finanzas.cuentas-bancarias.index', ['activa' => 'false', 'search' => 'Bicentenario']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $id);
    });

    test('responde 404 al actualizar una cuenta inexistente', function () {
        comoUsuario(usuarioCon(Permission::FinanzasConfiguracionUpdate))
            ->putJson(route('finanzas.cuentas-bancarias.update', 99999), [
                'banco_codigo' => '0175',
                'banco_nombre' => 'Banco Bicentenario',
                'titular' => 'Plantel',
                'rif_titular' => 'J-00000000-0',
                'acepta_transferencia' => true,
                'numero_cuenta' => '01750001230000123456',
                'tipo_cuenta' => 'corriente',
                'acepta_pago_movil' => false,
                'parser_formato' => 'bicentenario',
            ])
            ->assertNotFound();
    });

    test('valida métodos obligatorios, número de cuenta, pago móvil y formato de parser', function () {
        $admin = usuarioCon(Permission::FinanzasConfiguracionUpdate);

        comoUsuario($admin)->postJson(route('finanzas.cuentas-bancarias.store'), [
            'banco_codigo' => '0175',
            'banco_nombre' => 'Banco Bicentenario',
            'titular' => 'Plantel',
            'rif_titular' => 'J-00000000-0',
            'acepta_transferencia' => false,
            'acepta_pago_movil' => false,
            'parser_formato' => 'formato_invalido',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['acepta_transferencia', 'parser_formato']);

        comoUsuario($admin)->postJson(route('finanzas.cuentas-bancarias.store'), [
            'banco_codigo' => '175',
            'banco_nombre' => 'Banco Bicentenario',
            'titular' => 'Plantel',
            'rif_titular' => 'J-00000000-0',
            'acepta_transferencia' => true,
            'numero_cuenta' => '12345',
            'acepta_pago_movil' => true,
            'parser_formato' => 'bicentenario',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'banco_codigo',
                'numero_cuenta',
                'tipo_cuenta',
                'pago_movil_telefono',
                'pago_movil_documento',
            ]);
    });
});
