<?php

use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Finanzas\ConfiguracionFinanzas;

describe('GET /api/v1/finanzas/configuracion', function () {
    test('sin permisos de finanzas responde 403', function () {
        comoUsuario(usuarioCon(Role::Representante))
            ->getJson(route('finanzas.configuracion.show'))
            ->assertForbidden();
    });

    test('devuelve los defaults acordados y es idempotente', function (Permission $permiso) {
        comoUsuario(usuarioCon($permiso))
            ->getJson(route('finanzas.configuracion.show'))
            ->assertOk()
            ->assertJsonPath('status', 200)
            ->assertJsonPath('data.moneda_defecto', 'USD')
            ->assertJsonPath('data.dia_vencimiento_mensualidad', 5)
            ->assertJsonPath('data.generacion_mensual_activa', false)
            ->assertJsonPath('data.dia_generacion_mensual', 1)
            ->assertJsonPath('data.meses_generacion', null)
            ->assertJsonPath('data.auto_cobrar_mensualidad', true)
            ->assertJsonPath('data.dias_gracia_mora', 5)
            ->assertJsonPath('data.bloquear_boletas_por_mora', true)
            ->assertJsonPath('data.umbral_deudas_vencidas_bloqueo', 1)
            ->assertJsonPath('data.bloquear_alcance', 'estudiante')
            ->assertJsonPath('data.permitir_transferencia_monedero', false);

        expect(ConfiguracionFinanzas::count())->toBe(1);
    })->with([
        Permission::FinanzasConfiguracionUpdate,
        Permission::FinanzasDeudaShow,
        Permission::FinanzasTasaUpdate,
    ]);
});

describe('PUT /api/v1/finanzas/configuracion', function () {
    test('sin finanzas.configuracion.update responde 403', function () {
        comoUsuario(usuarioCon(Permission::FinanzasDeudaShow))
            ->putJson(route('finanzas.configuracion.update'), [])
            ->assertForbidden();
    });

    test('actualiza reglas financieras, normaliza meses y registra actor', function () {
        $admin = usuarioCon(Permission::FinanzasConfiguracionUpdate);

        comoUsuario($admin)
            ->putJson(route('finanzas.configuracion.update'), [
                'moneda_defecto' => 'USD',
                'dia_vencimiento_mensualidad' => 10,
                'generacion_mensual_activa' => true,
                'dia_generacion_mensual' => 1,
                'meses_generacion' => [10, 9, 10, 1, 2],
                'auto_cobrar_mensualidad' => false,
                'dias_gracia_mora' => 0,
                'bloquear_boletas_por_mora' => true,
                'umbral_deudas_vencidas_bloqueo' => 2,
                'bloquear_alcance' => 'representante',
                'mensaje_bloqueo_boleta' => 'Acércate a administración para regularizar tu cuenta.',
                'permitir_transferencia_monedero' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.dia_vencimiento_mensualidad', 10)
            ->assertJsonPath('data.generacion_mensual_activa', true)
            ->assertJsonPath('data.meses_generacion', [1, 2, 9, 10])
            ->assertJsonPath('data.auto_cobrar_mensualidad', false)
            ->assertJsonPath('data.dias_gracia_mora', 0)
            ->assertJsonPath('data.umbral_deudas_vencidas_bloqueo', 2)
            ->assertJsonPath('data.bloquear_alcance', 'representante')
            ->assertJsonPath('data.permitir_transferencia_monedero', true)
            ->assertJsonPath('data.actualizada_por.id', $admin->id);
    });

    test('valida rangos y enums', function () {
        comoUsuario(usuarioCon(Permission::FinanzasConfiguracionUpdate))
            ->putJson(route('finanzas.configuracion.update'), [
                'moneda_defecto' => 'EUR',
                'dia_vencimiento_mensualidad' => 31,
                'generacion_mensual_activa' => true,
                'dia_generacion_mensual' => 0,
                'meses_generacion' => [13],
                'auto_cobrar_mensualidad' => true,
                'dias_gracia_mora' => -1,
                'bloquear_boletas_por_mora' => true,
                'umbral_deudas_vencidas_bloqueo' => 0,
                'bloquear_alcance' => 'seccion',
                'permitir_transferencia_monedero' => false,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'moneda_defecto',
                'dia_vencimiento_mensualidad',
                'dia_generacion_mensual',
                'meses_generacion.0',
                'dias_gracia_mora',
                'umbral_deudas_vencidas_bloqueo',
                'bloquear_alcance',
            ]);
    });
});
