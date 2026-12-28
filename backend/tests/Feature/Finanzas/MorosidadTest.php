<?php

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Academico\NivelEducativo;
use App\Enums\Finanzas\AlcanceBloqueo;
use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\TipoConcepto;
use App\Enums\Notas\OrigenNota;
use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Notas\NotaLapso;
use App\Models\Usuarios\Estudiante;
use App\Services\Documentos\BoletaService;
use App\Services\Documentos\GeneradorBoletaPdf;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Storage;

/**
 * Escenario con 1 representante, 2 hermanos inscritos, boleta publicada en L1
 * y opción de crear deuda vencida para el primero.
 *
 * @return array<string, mixed>
 */
function crearEscenarioMorosidad(): array
{
    Storage::fake('local');
    $admin = usuarioCon(Role::Admin);
    $rep = usuarioCon(Role::Representante);
    $otroRep = usuarioCon(Role::Representante);

    $periodo = PeriodoEscolar::query()->create([
        'nombre' => '2026-2027',
        'fecha_inicio' => '2026-09-15',
        'fecha_fin' => '2027-07-15',
        'estado' => EstadoPeriodo::Activo,
        'abierto_at' => now(),
    ]);
    $lapso1 = Lapso::query()->create([
        'periodo_escolar_id' => $periodo->id,
        'numero' => 1,
        'nombre' => '1.º Lapso',
        'fecha_inicio' => '2026-09-15',
        'fecha_fin' => '2026-12-15',
        'estado' => EstadoLapso::Cerrado,
        'carga_abierta' => false,
    ]);
    $plan = PlanEstudio::query()->create([
        'nombre' => 'Telemática',
        'codigo_ministerio' => '31019',
        'nivel' => NivelEducativo::MediaTecnica,
        'escala' => EscalaEvaluacion::Numerica,
        'activo' => true,
    ]);
    $grado = Grado::query()->create(['plan_estudio_id' => $plan->id, 'nombre' => '1.er Año', 'nombre_corto' => '1.º', 'orden' => 1]);
    $mat = Materia::query()->create(['codigo' => 'MAT-MORA', 'nombre' => 'Matemática', 'nombre_corto' => 'MAT', 'es_pasantia' => false, 'activa' => true]);
    PensumMateria::query()->create(['grado_id' => $grado->id, 'materia_id' => $mat->id, 'orden' => 1]);
    $seccion = Seccion::query()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id, 'letra' => 'A']);

    $est1 = Estudiante::factory()->create(['nombres' => 'Sofía', 'apellidos' => 'Vega']);
    $est2 = Estudiante::factory()->create(['nombres' => 'Diego', 'apellidos' => 'Vega']);
    $est1->representantes()->attach($rep->id, ['parentesco' => Parentesco::Madre->value, 'principal' => true]);
    $est2->representantes()->attach($rep->id, ['parentesco' => Parentesco::Madre->value, 'principal' => true]);

    $generador = app(GeneradorBoletaPdf::class);
    $boletaService = app(BoletaService::class);
    $boletas = [];
    foreach ([$est1, $est2] as $i => $est) {
        $insc = Inscripcion::query()->create([
            'periodo_escolar_id' => $periodo->id,
            'seccion_id' => $seccion->id,
            'estudiante_id' => $est->id,
            'numero_lista' => $i + 1,
            'estado' => EstadoInscripcion::Activa,
            'fecha_inscripcion' => '2026-09-15',
            'inscrito_por' => $admin->id,
        ]);
        NotaLapso::query()->create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $mat->id,
            'lapso_id' => $lapso1->id,
            'nota_numerica' => 16,
            'origen' => OrigenNota::Directa,
            'cargada_por' => $admin->id,
        ]);
        $boleta = $generador->generar($insc, 1, $admin);
        $boletaService->publicarBoleta($admin, $boleta);
        $boletas[$est->id] = $boleta;
    }

    $tz = (string) config('app.school_timezone', 'America/Caracas');
    $vencida = CarbonImmutable::now($tz)->startOfDay()->subDays(10)->toDateString();
    $deuda = Deuda::query()->create([
        'periodo_escolar_id' => $periodo->id,
        'estudiante_id' => $est1->id,
        'representante_id' => $rep->id,
        'tipo' => TipoConcepto::Mensualidad,
        'descripcion' => 'Mensualidad vencida',
        'mes_correspondiente' => '2026-10',
        'moneda' => Moneda::Usd,
        'monto_original_centavos' => 2500,
        'monto_centavos' => 2500,
        'estado' => EstadoDeuda::Pendiente,
        'fecha_emision' => '2026-10-01',
        'fecha_vencimiento' => $vencida,
        'creada_por' => $admin->id,
    ]);

    return compact('admin', 'rep', 'otroRep', 'seccion', 'est1', 'est2', 'boletas', 'deuda');
}

describe('permisos', function () {
    test('sin permisos de finanzas responden 403', function () {
        $rep = usuarioCon(Role::Representante);

        comoUsuario($rep)->getJson(route('finanzas.morosidad.index'))->assertForbidden();
        comoUsuario($rep)->postJson(route('finanzas.exenciones.store'), [])->assertForbidden();
        comoUsuario($rep)->deleteJson(route('finanzas.exenciones.destroy', 1))->assertForbidden();
    });
});

describe('bloqueo de boletas y notas por morosidad', function () {
    test('bloquea notas y descarga de boleta al representante, mantiene 404 para ajenos y nunca bloquea a staff', function () {
        $ctx = crearEscenarioMorosidad();
        $b1 = $ctx['boletas'][$ctx['est1']->id];
        $b2 = $ctx['boletas'][$ctx['est2']->id];

        // 1. Representante: est1 bloqueado en /notas y /boletas; est2 (hermano) al día con alcance = estudiante
        comoUsuario($ctx['rep'])
            ->getJson("/api/v1/mis-estudiantes/{$ctx['est1']->id}/notas")
            ->assertOk()
            ->assertJsonPath('data.bloqueo_morosidad.bloqueada', true)
            ->assertJsonCount(0, 'data.materias');

        comoUsuario($ctx['rep'])
            ->getJson("/api/v1/mis-estudiantes/{$ctx['est1']->id}/boletas")
            ->assertOk()
            ->assertJsonPath('bloqueo_morosidad.bloqueada', true)
            ->assertJsonPath('data.0.bloqueada', true)
            ->assertJsonPath('data.0.descargable', false);

        comoUsuario($ctx['rep'])
            ->getJson("/api/v1/mis-estudiantes/{$ctx['est1']->id}/boletas/{$b1->id}/descargar")
            ->assertForbidden()
            ->assertJsonPath('code', 'BOLETA_BLOQUEADA_MOROSIDAD');

        comoUsuario($ctx['rep'])
            ->getJson("/api/v1/mis-estudiantes/{$ctx['est2']->id}/notas")
            ->assertOk()
            ->assertJsonPath('data.bloqueo_morosidad.bloqueada', false)
            ->assertJsonCount(1, 'data.materias');

        // 2. Ajeno sigue recibiendo 404 (no revela existencia ni mora)
        comoUsuario($ctx['otroRep'])
            ->getJson("/api/v1/mis-estudiantes/{$ctx['est1']->id}/boletas/{$b1->id}/descargar")
            ->assertNotFound();

        // 3. Staff ve chip `retenida_morosidad` en resumen de sección y sí descarga el PDF
        $resSeccion = comoUsuario($ctx['admin'])
            ->getJson("/api/v1/documentos/boletas/secciones/{$ctx['seccion']->id}")
            ->assertOk();
        $filas = collect($resSeccion->json('data.estudiantes'))->keyBy(fn ($f) => $f['estudiante']['id']);
        expect($filas[$ctx['est1']->id]['retenida_morosidad'])->toBeTrue()
            ->and($filas[$ctx['est2']->id]['retenida_morosidad'])->toBeFalse();

        comoUsuario($ctx['admin'])->get("/api/v1/documentos/boletas/{$b1->id}/descargar")->assertOk();

        // 4. Alcance = representante bloquea también al hermano
        ConfiguracionFinanzas::actual()->update(['bloquear_alcance' => AlcanceBloqueo::Representante]);
        comoUsuario($ctx['rep'])
            ->getJson("/api/v1/mis-estudiantes/{$ctx['est2']->id}/boletas/{$b2->id}/descargar")
            ->assertForbidden()
            ->assertJsonPath('code', 'BOLETA_BLOQUEADA_MOROSIDAD');

        // 5. Interruptor global desactivado desbloquea a ambos
        ConfiguracionFinanzas::actual()->update(['bloquear_boletas_por_mora' => false]);
        comoUsuario($ctx['rep'])->get("/api/v1/mis-estudiantes/{$ctx['est1']->id}/boletas/{$b1->id}/descargar")->assertOk();
    });

    test('exención temporal desbloquea, revocarla vuelve a bloquear y saldar la deuda libera la boleta', function () {
        $ctx = crearEscenarioMorosidad();
        $b1 = $ctx['boletas'][$ctx['est1']->id];

        comoUsuario($ctx['admin'])->getJson(route('finanzas.morosidad.index', ['estado' => 'retenida']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.estudiante_id', $ctx['est1']->id)
            ->assertJsonPath('data.0.bloqueada', true);

        $exencionId = comoUsuario($ctx['admin'])->postJson(route('finanzas.exenciones.store'), [
            'estudiante_id' => $ctx['est1']->id,
            'motivo' => 'Convenio de pago aprobado',
        ])->assertCreated()->json('data.id');

        comoUsuario($ctx['rep'])->get("/api/v1/mis-estudiantes/{$ctx['est1']->id}/boletas/{$b1->id}/descargar")->assertOk();
        comoUsuario($ctx['admin'])->getJson(route('finanzas.morosidad.index', ['estado' => 'exenta']))
            ->assertOk()
            ->assertJsonCount(1, 'data');

        comoUsuario($ctx['admin'])->deleteJson(route('finanzas.exenciones.destroy', $exencionId))->assertOk();
        comoUsuario($ctx['rep'])->getJson("/api/v1/mis-estudiantes/{$ctx['est1']->id}/boletas/{$b1->id}/descargar")->assertForbidden();

        // Al saldar la deuda, se desbloquea automáticamente
        $ctx['deuda']->update(['pagado_centavos' => 2500, 'estado' => EstadoDeuda::Pagada, 'pagada_at' => now()]);
        comoUsuario($ctx['rep'])->get("/api/v1/mis-estudiantes/{$ctx['est1']->id}/boletas/{$b1->id}/descargar")->assertOk();
    });

    test('deuda directa al representante no retiene en alcance estudiante pero si en representante y lista ambos hijos', function () {
        $ctx = crearEscenarioMorosidad();
        $periodoId = $ctx['deuda']->periodo_escolar_id;
        $ctx['deuda']->delete();

        $tz = (string) config('app.school_timezone', 'America/Caracas');
        $vencida = CarbonImmutable::now($tz)->startOfDay()->subDays(10)->toDateString();
        Deuda::query()->create([
            'periodo_escolar_id' => $periodoId,
            'estudiante_id' => null,
            'representante_id' => $ctx['rep']->id,
            'tipo' => TipoConcepto::Otro,
            'descripcion' => 'Cuota familiar',
            'moneda' => Moneda::Usd,
            'monto_original_centavos' => 1500,
            'monto_centavos' => 1500,
            'estado' => EstadoDeuda::Pendiente,
            'fecha_emision' => '2026-10-01',
            'fecha_vencimiento' => $vencida,
            'creada_por' => $ctx['admin']->id,
        ]);

        // Alcance estudiante: no retiene ni lista
        ConfiguracionFinanzas::actual()->update(['bloquear_alcance' => AlcanceBloqueo::Estudiante]);
        comoUsuario($ctx['rep'])->get("/api/v1/mis-estudiantes/{$ctx['est1']->id}/boletas/{$ctx['boletas'][$ctx['est1']->id]->id}/descargar")->assertOk();
        comoUsuario($ctx['admin'])->getJson(route('finanzas.morosidad.index'))
            ->assertOk()
            ->assertJsonCount(0, 'data');

        // Alcance representante: retiene a ambos hijos y ambos aparecen en morosidad
        ConfiguracionFinanzas::actual()->update(['bloquear_alcance' => AlcanceBloqueo::Representante]);
        comoUsuario($ctx['rep'])->getJson("/api/v1/mis-estudiantes/{$ctx['est1']->id}/boletas/{$ctx['boletas'][$ctx['est1']->id]->id}/descargar")
            ->assertForbidden()
            ->assertJsonPath('code', 'BOLETA_BLOQUEADA_MOROSIDAD');
        comoUsuario($ctx['rep'])->getJson("/api/v1/mis-estudiantes/{$ctx['est2']->id}/boletas/{$ctx['boletas'][$ctx['est2']->id]->id}/descargar")
            ->assertForbidden()
            ->assertJsonPath('code', 'BOLETA_BLOQUEADA_MOROSIDAD');

        comoUsuario($ctx['admin'])->getJson(route('finanzas.morosidad.index'))
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.deudas_vencidas_count', 1)
            ->assertJsonPath('data.0.monto_vencido_usd', '15.00')
            ->assertJsonPath('data.1.deudas_vencidas_count', 1)
            ->assertJsonPath('data.1.monto_vencido_usd', '15.00');
    });
});
