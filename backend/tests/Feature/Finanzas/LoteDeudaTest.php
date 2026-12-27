<?php

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Academico\NivelEducativo;
use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\EstadoLoteFinanza;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\OrigenLoteFinanza;
use App\Enums\Finanzas\TipoConcepto;
use App\Enums\Permission;
use App\Enums\QueueName;
use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Jobs\Finanzas\GenerarLoteDeudas;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Finanzas\ConceptoCobro;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\DeudaLote;
use App\Models\Finanzas\Monedero;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Services\Finanzas\LoteDeudaService;
use Illuminate\Support\Facades\Queue;

/** @return array{periodo: PeriodoEscolar, plan: PlanEstudio, grado: Grado, seccion: Seccion, regular: Estudiante, becado: Estudiante, sinRep: Estudiante, rep: User} */
function crearEscenarioLotes(): array
{
    $periodo = PeriodoEscolar::query()->create([
        'nombre' => '2026-2027',
        'fecha_inicio' => '2026-09-15',
        'fecha_fin' => '2027-07-15',
        'estado' => EstadoPeriodo::Activo,
        'abierto_at' => now(),
    ]);
    $plan = PlanEstudio::query()->create([
        'nombre' => 'Educación Primaria',
        'codigo_ministerio' => '11000',
        'nivel' => NivelEducativo::Primaria,
        'escala' => EscalaEvaluacion::Literal,
        'activo' => true,
    ]);
    $grado = Grado::query()->create(['plan_estudio_id' => $plan->id, 'nombre' => '1.º Grado', 'nombre_corto' => '1.º', 'orden' => 1]);
    $seccion = Seccion::query()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id, 'letra' => 'A']);

    $rep = User::factory()->create();
    $regular = Estudiante::factory()->create(['becado' => false]);
    $regular->representantes()->attach($rep->id, ['parentesco' => Parentesco::Madre->value, 'principal' => true]);

    $becado = Estudiante::factory()->create(['becado' => true]);
    $becado->representantes()->attach($rep->id, ['parentesco' => Parentesco::Madre->value, 'principal' => true]);

    $sinRep = Estudiante::factory()->create(['becado' => false]);

    foreach ([$regular, $becado, $sinRep] as $i => $est) {
        Inscripcion::query()->create([
            'periodo_escolar_id' => $periodo->id,
            'seccion_id' => $seccion->id,
            'estudiante_id' => $est->id,
            'numero_lista' => $i + 1,
            'estado' => EstadoInscripcion::Activa,
            'fecha_inscripcion' => '2026-09-15',
        ]);
    }

    return compact('periodo', 'plan', 'grado', 'seccion', 'regular', 'becado', 'sinRep', 'rep');
}

describe('permisos', function () {
    test('sin permisos de lotes responden 403', function () {
        $rep = usuarioCon(Role::Representante);

        comoUsuario($rep)->getJson(route('finanzas.lotes.index'))->assertForbidden();
        comoUsuario($rep)->postJson(route('finanzas.lotes.previsualizar'), [])->assertForbidden();
        comoUsuario($rep)->postJson(route('finanzas.lotes.store'), [])->assertForbidden();
    });
});

describe('previsualización y lotes manuales', function () {
    test('previsualiza sin escribir en BD, encola en cola default y procesa con idempotencia y auto-cobro', function () {
        Queue::fake();
        $ctx = crearEscenarioLotes();
        $admin = usuarioCon(Permission::FinanzasDeudaShow, Permission::FinanzasDeudaCreate, Permission::FinanzasMonederoUpdate);

        comoUsuario($admin)->postJson(route('finanzas.monederos.ajuste', $ctx['rep']->id), [
            'direccion' => 'credito',
            'monto' => '20.00',
            'descripcion' => 'Pago adelantado',
        ])->assertCreated();

        $payload = [
            'periodo_escolar_id' => $ctx['periodo']->id,
            'tipo' => 'mensualidad',
            'descripcion' => 'Mensualidad Octubre 2026',
            'mes_correspondiente' => '2026-10',
            'moneda' => 'USD',
            'monto' => '20.00',
            'fecha_emision' => '2026-10-01',
            'fecha_vencimiento' => '2026-10-05',
            'alcance' => [
                'tipo' => 'periodo',
                'omitir_becados' => true,
                'auto_cobrar_monedero' => true,
            ],
        ];

        comoUsuario($admin)->postJson(route('finanzas.lotes.previsualizar'), $payload)
            ->assertOk()
            ->assertJsonPath('data.total_objetivo', 3)
            ->assertJsonPath('data.a_crear', 1)
            ->assertJsonPath('data.becados_omitidos', 1)
            ->assertJsonPath('data.sin_representante_principal_count', 1)
            ->assertJsonPath('data.monto_total_estimado', '20.00');

        expect(Deuda::count())->toBe(0);

        $loteId = comoUsuario($admin)->postJson(route('finanzas.lotes.store'), $payload)
            ->assertStatus(202)
            ->assertJsonPath('data.estado', EstadoLoteFinanza::Pendiente->value)
            ->json('data.id');

        Queue::assertPushedOn(QueueName::Default->value, GenerarLoteDeudas::class);

        app(LoteDeudaService::class)->procesarLote(DeudaLote::findOrFail($loteId));

        comoUsuario($admin)->getJson(route('finanzas.lotes.show', $loteId))
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoLoteFinanza::Completado->value)
            ->assertJsonPath('data.creadas', 1)
            ->assertJsonPath('data.omitidas', 1)
            ->assertJsonPath('data.fallidas', 1)
            ->assertJsonCount(1, 'data.detalle_incidencias');

        expect(Deuda::where('estudiante_id', $ctx['regular']->id)->value('estado'))->toBe(EstadoDeuda::Pagada)
            ->and(Monedero::where('user_id', $ctx['rep']->id)->value('saldo_centavos'))->toBe(0);

        // Segunda ejecución idempotente: no duplica la deuda ya creada
        $lote2 = DeudaLote::findOrFail(
            comoUsuario($admin)->postJson(route('finanzas.lotes.store'), $payload)->assertStatus(202)->json('data.id')
        );
        app(LoteDeudaService::class)->procesarLote($lote2);

        expect($lote2->fresh()->creadas)->toBe(0)
            ->and($lote2->fresh()->omitidas)->toBe(2)
            ->and(Deuda::count())->toBe(1);
    });
});

describe('generación automática mensual', function () {
    test('no encola si está desactivada, y al activarla genera lotes automáticos idempotentes', function () {
        Queue::fake();
        $ctx = crearEscenarioLotes();

        ConceptoCobro::query()->create([
            'nombre' => 'Mensualidad Primaria',
            'tipo' => TipoConcepto::Mensualidad,
            'moneda' => Moneda::Usd,
            'monto_centavos' => 2500,
            'aplica_becados' => false,
            'nivel' => NivelEducativo::Primaria,
            'activo' => true,
        ]);

        $config = ConfiguracionFinanzas::actual();
        $this->artisan('finanzas:generar-mensualidades')->assertSuccessful();
        Queue::assertNothingPushed();

        $config->update([
            'generacion_mensual_activa' => true,
            'dia_generacion_mensual' => 1,
            'meses_generacion' => [now('America/Caracas')->month],
            'auto_cobrar_mensualidad' => true,
        ]);

        $this->artisan('finanzas:generar-mensualidades')->assertSuccessful();
        Queue::assertPushed(GenerarLoteDeudas::class, 1);
        Queue::assertPushedOn(QueueName::Default->value, GenerarLoteDeudas::class);

        $lote = DeudaLote::firstOrFail();
        expect($lote->origen)->toBe(OrigenLoteFinanza::Automatico)
            ->and($lote->solicitado_por)->toBeNull();

        app(LoteDeudaService::class)->procesarLote($lote);
        $deuda = Deuda::where('estudiante_id', $ctx['regular']->id)->whereNull('creada_por')->firstOrFail();
        $deuda->update(['estado' => EstadoDeuda::Pagada, 'pagado_centavos' => $deuda->monto_centavos]);

        $admin = usuarioCon(Permission::FinanzasDeudaShow);
        comoUsuario($admin)
            ->getJson(route('finanzas.lotes.index'))
            ->assertOk()
            ->assertJsonPath('data.0.deudas_pagadas_count', 1)
            ->assertJsonPath('data.0.deudas_abiertas_count', 0);

        comoUsuario($admin)
            ->getJson(route('finanzas.deudas.index', ['lote_id' => $lote->id]))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.lote_id', $lote->id);

        // Segunda corrida en el mismo mes no duplica
        $this->artisan('finanzas:generar-mensualidades')->assertSuccessful();
        expect(DeudaLote::count())->toBe(1);
    });
});
