<?php

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\OrigenTasaCambio;
use App\Enums\Finanzas\TipoMovimientoMonedero;
use App\Enums\Permission;
use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\MonederoMovimiento;
use App\Models\Finanzas\TasaCambio;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Carbon\CarbonImmutable;

describe('permisos', function () {
    test('sin permisos de deudas responden 403', function () {
        $rep = usuarioCon(Role::Representante);

        comoUsuario($rep)->getJson(route('finanzas.resumen'))->assertForbidden();
        comoUsuario($rep)->getJson(route('finanzas.deudas.index'))->assertForbidden();
        comoUsuario($rep)->postJson(route('finanzas.deudas.store'), [])->assertForbidden();
        comoUsuario($rep)->getJson(route('finanzas.representantes.index', ['q' => 'Ana']))->assertForbidden();
        comoUsuario($rep)->postJson(route('finanzas.deudas.abonar', 1), [])->assertForbidden();
        comoUsuario($rep)->postJson(route('finanzas.deudas.exonerar', 1), [])->assertForbidden();
        comoUsuario($rep)->postJson(route('finanzas.deudas.anular', 1), [])->assertForbidden();
    });
});

describe('búsqueda de representantes para deudas', function () {
    test('busca solo representantes por nombre o cédula sin requerir acceso al directorio de usuarios', function () {
        $admin = usuarioCon(Permission::FinanzasDeudaCreate);
        $ana = usuarioCon(Role::Representante);
        $ana->forceFill(['name' => 'Ana Pérez', 'username' => '15123456'])->save();
        $carlos = usuarioCon(Role::Representante);
        $carlos->forceFill(['name' => 'Carlos Ruiz', 'username' => '18234567'])->save();
        User::factory()->create(['name' => 'Ana Administradora', 'username' => '11111111']);

        comoUsuario($admin)
            ->getJson(route('finanzas.representantes.index', ['q' => 'Ana']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $ana->id)
            ->assertJsonPath('data.0.name', 'Ana Pérez')
            ->assertJsonStructure(['data' => [['id', 'name', 'username']]]);

        comoUsuario($admin)
            ->getJson(route('finanzas.representantes.index', ['q' => '18234567']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $carlos->id);

        for ($indice = 1; $indice <= 11; $indice++) {
            $representante = usuarioCon(Role::Representante);
            $representante->forceFill([
                'name' => sprintf('Ana %02d', $indice),
                'username' => sprintf('1555%04d', $indice),
            ])->save();
        }

        comoUsuario($admin)
            ->getJson(route('finanzas.representantes.index', ['q' => 'Ana']))
            ->assertOk()
            ->assertJsonCount(10, 'data');
    });

    test('exige al menos dos caracteres para buscar representantes', function () {
        $admin = usuarioCon(Permission::FinanzasDeudaCreate);

        comoUsuario($admin)
            ->getJson(route('finanzas.representantes.index', ['q' => 'A']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('q');
    });
});

describe('creación, filtros y resumen', function () {
    test('crea deuda individual usando representante principal, descuento y auto_cobrar_monedero', function () {
        $admin = usuarioCon(Permission::FinanzasDeudaCreate, Permission::FinanzasDeudaShow, Permission::FinanzasMonederoUpdate);
        $rep = User::factory()->create(['name' => 'Carlos Ruiz']);
        $est = Estudiante::factory()->create(['nombres' => 'Sofía', 'apellidos' => 'Ruiz']);
        $est->representantes()->attach($rep->id, ['parentesco' => Parentesco::Padre->value, 'principal' => true]);

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $rep->id), [
            'direccion' => 'credito',
            'monto' => '10.00',
            'descripcion' => 'Saldo previo',
        ])->assertCreated();

        $res = comoUsuario($admin)->postJson(route('finanzas.deudas.store'), [
            'estudiante_id' => $est->id,
            'tipo' => 'mensualidad',
            'descripcion' => 'Mensualidad Octubre',
            'mes_correspondiente' => '2026-10',
            'moneda' => 'USD',
            'monto' => '25.00',
            'descuento' => '5.00',
            'motivo_ajuste' => 'Descuento hermano',
            'fecha_emision' => '2026-10-01',
            'fecha_vencimiento' => '2026-10-05',
            'auto_cobrar_monedero' => true,
        ])
            ->assertCreated()
            ->assertJsonPath('data.representante_id', $rep->id)
            ->assertJsonPath('data.monto_centavos', 2000)
            ->assertJsonPath('data.pagado_centavos', 1000)
            ->assertJsonPath('data.saldo_pendiente', '10.00')
            ->assertJsonPath('data.estado', EstadoDeuda::Parcial->value);

        expect(Monedero::where('user_id', $rep->id)->value('saldo_centavos'))->toBe(0);

        comoUsuario($admin)->getJson(route('finanzas.deudas.show', $res->json('data.id')))
            ->assertOk()
            ->assertJsonPath('data.monedero_saldo_centavos', 0)
            ->assertJsonCount(1, 'data.abonos');
    });

    test('asigna automaticamente el periodo escolar activo al crear deuda individual sin periodo', function () {
        $admin = usuarioCon(Permission::FinanzasDeudaCreate);
        $rep = User::factory()->create();
        $periodo = PeriodoEscolar::query()->create([
            'nombre' => '2026-2027',
            'fecha_inicio' => '2026-09-15',
            'fecha_fin' => '2027-07-15',
            'estado' => EstadoPeriodo::Activo,
            'abierto_at' => now(),
        ]);

        comoUsuario($admin)->postJson(route('finanzas.deudas.store'), [
            'representante_id' => $rep->id,
            'tipo' => 'otro',
            'descripcion' => 'Carné estudiantil',
            'moneda' => 'USD',
            'monto' => '8.00',
            'fecha_emision' => '2026-10-01',
            'fecha_vencimiento' => '2026-10-05',
        ])
            ->assertCreated()
            ->assertJsonPath('data.periodo_escolar_id', $periodo->id);
    });

    test('calcula vencidas y resumen respetando dias_gracia_mora', function () {
        $admin = usuarioCon(Permission::FinanzasDeudaCreate, Permission::FinanzasDeudaShow);
        $rep = User::factory()->create();
        $est = Estudiante::factory()->create();
        $est->representantes()->attach($rep->id, ['parentesco' => Parentesco::Madre->value, 'principal' => true]);

        $config = ConfiguracionFinanzas::actual();
        $config->update(['dias_gracia_mora' => 5]);

        $tz = (string) config('app.school_timezone', 'America/Caracas');
        $hoy = CarbonImmutable::now($tz)->startOfDay();

        // En gracia (vence hace 3 días <= 5)
        comoUsuario($admin)->postJson(route('finanzas.deudas.store'), [
            'estudiante_id' => $est->id,
            'tipo' => 'otro',
            'descripcion' => 'En gracia',
            'moneda' => 'USD',
            'monto' => '15.00',
            'fecha_emision' => $hoy->subDays(10)->toDateString(),
            'fecha_vencimiento' => $hoy->subDays(3)->toDateString(),
        ])->assertCreated()->assertJsonPath('data.vencida', false);

        // Vencida (vence hace 6 días > 5)
        $vencidaId = comoUsuario($admin)->postJson(route('finanzas.deudas.store'), [
            'estudiante_id' => $est->id,
            'tipo' => 'mensualidad',
            'descripcion' => 'Vencida',
            'mes_correspondiente' => $hoy->format('Y-m'),
            'moneda' => 'USD',
            'monto' => '20.00',
            'fecha_emision' => $hoy->subDays(15)->toDateString(),
            'fecha_vencimiento' => $hoy->subDays(6)->toDateString(),
        ])->assertCreated()->assertJsonPath('data.vencida', true)->json('data.id');

        comoUsuario($admin)->getJson(route('finanzas.deudas.index', ['vencidas' => 'true']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $vencidaId);

        comoUsuario($admin)->getJson(route('finanzas.resumen'))
            ->assertOk()
            ->assertJsonPath('data.por_cobrar_usd', '35.00')
            ->assertJsonPath('data.vencido_usd', '20.00')
            ->assertJsonPath('data.deudas_vencidas_count', 1)
            ->assertJsonPath('data.estudiantes_morosos_count', 1);
    });
});

describe('abonos, exoneración y anulación', function () {
    test('permite abono en taquilla en VES a tasa BCV, bloquea sobrepago y liquida saldo', function () {
        TasaCambio::create([
            'moneda_origen' => 'USD',
            'tasa_x10000' => 500000,
            'fecha_valor' => '2026-12-18',
            'origen' => OrigenTasaCambio::BcvAuto,
        ]);

        $admin = usuarioCon(Permission::FinanzasDeudaCreate, Permission::FinanzasDeudaUpdate);
        $rep = User::factory()->create();

        $id = comoUsuario($admin)->postJson(route('finanzas.deudas.store'), [
            'representante_id' => $rep->id,
            'tipo' => 'otro',
            'descripcion' => 'Uniforme',
            'moneda' => 'USD',
            'monto' => '20.00',
            'fecha_emision' => '2026-12-01',
            'fecha_vencimiento' => '2026-12-10',
        ])->assertCreated()->json('data.id');

        // 500.00 VES / 50.0000 = 10.00 USD
        comoUsuario($admin)->postJson(route('finanzas.deudas.abonar', $id), [
            'origen' => 'taquilla',
            'moneda_recibida' => 'VES',
            'monto' => '500.00',
            'referencia' => 'EFECT-1',
        ])
            ->assertCreated()
            ->assertJsonPath('data.deuda.estado', EstadoDeuda::Parcial->value)
            ->assertJsonPath('data.deuda.pagado', '10.00')
            ->assertJsonPath('data.abono.tasa_bcv', '50.0000');

        // Sobrepago rechazado
        comoUsuario($admin)->postJson(route('finanzas.deudas.abonar', $id), [
            'origen' => 'taquilla',
            'moneda_recibida' => 'USD',
            'monto' => '15.00',
        ])->assertUnprocessable()->assertJsonValidationErrors(['monto']);

        // Saldar resto
        comoUsuario($admin)->postJson(route('finanzas.deudas.abonar', $id), [
            'origen' => 'taquilla',
            'moneda_recibida' => 'USD',
            'monto' => '10.00',
        ])
            ->assertCreated()
            ->assertJsonPath('data.deuda.estado', EstadoDeuda::Pagada->value)
            ->assertJsonPath('data.deuda.saldo_pendiente_centavos', 0);
    });

    test('anular deuda reversa automáticamente los abonos de monedero y exonera deudas abiertas', function () {
        $admin = usuarioCon(Permission::FinanzasDeudaCreate, Permission::FinanzasDeudaUpdate, Permission::FinanzasMonederoUpdate);
        $rep = User::factory()->create();

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $rep->id), [
            'direccion' => 'credito',
            'monto' => '40.00',
            'descripcion' => 'Saldo inicial',
        ])->assertCreated();

        $d1 = comoUsuario($admin)->postJson(route('finanzas.deudas.store'), [
            'representante_id' => $rep->id,
            'tipo' => 'otro',
            'descripcion' => 'Error de cobro',
            'moneda' => 'USD',
            'monto' => '25.00',
            'fecha_emision' => '2026-12-01',
            'fecha_vencimiento' => '2026-12-05',
        ])->assertCreated()->json('data.id');

        comoUsuario($admin)->postJson(route('finanzas.deudas.abonar', $d1), [
            'origen' => 'monedero',
            'monto' => '25.00',
        ])->assertCreated();

        expect(Monedero::where('user_id', $rep->id)->value('saldo_centavos'))->toBe(1500);

        comoUsuario($admin)->postJson(route('finanzas.deudas.anular', $d1), [
            'motivo' => 'Cargo duplicado',
        ])
            ->assertOk()
            ->assertJsonPath('data.deuda.estado', EstadoDeuda::Anulada->value)
            ->assertJsonPath('data.reversos_monedero_count', 1)
            ->assertJsonPath('data.reversos_monedero', '25.00');

        expect(Monedero::where('user_id', $rep->id)->value('saldo_centavos'))->toBe(4000)
            ->and(MonederoMovimiento::where('tipo', TipoMovimientoMonedero::ReversoPagoDeuda)->count())->toBe(1)
            ->and(Deuda::find($d1)->abonos()->whereNotNull('anulado_at')->count())->toBe(1);

        $d2 = comoUsuario($admin)->postJson(route('finanzas.deudas.store'), [
            'representante_id' => $rep->id,
            'tipo' => 'otro',
            'descripcion' => 'A exonerar',
            'moneda' => 'USD',
            'monto' => '10.00',
            'fecha_emision' => '2026-12-01',
            'fecha_vencimiento' => '2026-12-05',
        ])->assertCreated()->json('data.id');

        comoUsuario($admin)->postJson(route('finanzas.deudas.exonerar', $d2), [
            'motivo' => 'Exoneración por dirección',
        ])
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoDeuda::Exonerada->value)
            ->assertJsonPath('data.saldo_pendiente_centavos', 0);
    });

    test('filtra abiertas en orden cronologico ascendente, soporta lote_id y agrupa por estudiante', function () {
        $admin = usuarioCon(Permission::FinanzasDeudaCreate, Permission::FinanzasDeudaShow);
        $rep = User::factory()->create(['name' => 'Ana Pérez']);
        $est = Estudiante::factory()->create(['nombres' => 'Sofía', 'apellidos' => 'Pérez']);
        $est->representantes()->attach($rep->id, ['parentesco' => Parentesco::Madre->value, 'principal' => true]);

        comoUsuario($admin)->postJson(route('finanzas.deudas.store'), [
            'estudiante_id' => $est->id,
            'tipo' => 'mensualidad',
            'descripcion' => 'Mensualidad Julio',
            'mes_correspondiente' => '2026-07',
            'moneda' => 'USD',
            'monto' => '20.00',
            'fecha_emision' => '2026-07-01',
            'fecha_vencimiento' => '2026-07-05',
        ])->assertCreated();

        comoUsuario($admin)->postJson(route('finanzas.deudas.store'), [
            'estudiante_id' => $est->id,
            'tipo' => 'mensualidad',
            'descripcion' => 'Mensualidad Mayo',
            'mes_correspondiente' => '2026-05',
            'moneda' => 'USD',
            'monto' => '20.00',
            'fecha_emision' => '2026-05-01',
            'fecha_vencimiento' => '2026-05-05',
        ])->assertCreated();

        $anuladaId = comoUsuario($admin)->postJson(route('finanzas.deudas.store'), [
            'estudiante_id' => $est->id,
            'tipo' => 'otro',
            'descripcion' => 'Excluida',
            'moneda' => 'USD',
            'monto' => '10.00',
            'fecha_emision' => '2026-04-01',
            'fecha_vencimiento' => '2026-04-05',
        ])->assertCreated()->json('data.id');
        Deuda::findOrFail($anuladaId)->update(['estado' => EstadoDeuda::Anulada]);

        comoUsuario($admin)
            ->getJson(route('finanzas.deudas.index', ['estado' => 'abiertas']))
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.descripcion', 'Mensualidad Mayo')
            ->assertJsonPath('data.1.descripcion', 'Mensualidad Julio');

        comoUsuario($admin)
            ->getJson(route('finanzas.deudas.por-estudiante', ['estado' => 'abiertas']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.abiertas_count', 2)
            ->assertJsonPath('data.0.saldo_pendiente_usd', '40.00')
            ->assertJsonPath('data.0.deudas.0.descripcion', 'Mensualidad Mayo')
            ->assertJsonPath('data.0.deudas.1.descripcion', 'Mensualidad Julio');

        comoUsuario(usuarioCon(Role::Representante))
            ->getJson(route('finanzas.deudas.por-estudiante'))
            ->assertForbidden();
    });
});
