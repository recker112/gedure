<?php

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Academico\NivelEducativo;
use App\Enums\Documentos\EstadoBoleta;
use App\Enums\Finanzas\EstadoLoteFinanza;
use App\Enums\Finanzas\MetodoPago;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\OrigenLoteFinanza;
use App\Enums\Finanzas\TipoConcepto;
use App\Enums\Finanzas\TipoVerificacionPago;
use App\Enums\Permission;
use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Events\Academico\EstadoAcademicoActualizado;
use App\Events\Comunicacion\TrabajoActualizado;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Documentos\Boleta;
use App\Models\Finanzas\CuentaBancaria;
use App\Models\Finanzas\DeudaLote;
use App\Models\Finanzas\PagoReportado;
use App\Models\Finanzas\TasaCambio;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Notifications\Documentos\BoletaPublicadaNotification;
use App\Notifications\Finanzas\DeudaCreadaNotification;
use App\Notifications\Finanzas\PagoRechazadoNotification;
use App\Notifications\Finanzas\PagoReportadoNotification;
use App\Notifications\Finanzas\PagoVerificadoNotification;
use App\Notifications\Sistema\TrabajoFinalizadoNotification;
use App\Services\Academico\LapsoService;
use App\Services\Academico\PeriodoService;
use App\Services\Documentos\BoletaService;
use App\Services\Finanzas\DeudaService;
use App\Services\Finanzas\LoteDeudaService;
use App\Services\Finanzas\MisPagosService;
use App\Services\Finanzas\PagoAcreditacionService;
use App\Services\Finanzas\PagoAdminService;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;

test('PeriodoService y LapsoService emiten EstadoAcademicoActualizado', function () {
    Event::fake([EstadoAcademicoActualizado::class]);

    $actor = usuarioCon(Role::Owner);
    $periodo = app(PeriodoService::class)->crear([
        'nombre' => '2026-2027',
        'fecha_inicio' => '2026-09-01',
        'fecha_fin' => '2027-07-31',
    ]);

    app(PeriodoService::class)->activar($periodo);
    $lapso1 = $periodo->lapsos()->where('numero', 1)->firstOrFail();
    app(LapsoService::class)->activar($lapso1);
    app(LapsoService::class)->abrirCarga($lapso1);
    app(LapsoService::class)->cerrarCarga($lapso1);
    app(LapsoService::class)->cerrar($lapso1, $actor);

    Event::assertDispatched(EstadoAcademicoActualizado::class, fn ($e) => $e->accion === 'periodo_activado' && $e->periodoId === $periodo->id);
    Event::assertDispatched(EstadoAcademicoActualizado::class, fn ($e) => $e->accion === 'lapso_activado' && $e->lapsoId === $lapso1->id);
    Event::assertDispatched(EstadoAcademicoActualizado::class, fn ($e) => $e->accion === 'carga_abierta' && $e->lapsoId === $lapso1->id);
    Event::assertDispatched(EstadoAcademicoActualizado::class, fn ($e) => $e->accion === 'carga_cerrada' && $e->lapsoId === $lapso1->id);
    Event::assertDispatched(EstadoAcademicoActualizado::class, fn ($e) => $e->accion === 'lapso_cerrado' && $e->lapsoId === $lapso1->id);
});

test('publicar una boleta notifica al representante activo una sola vez', function () {
    Notification::fake();

    $actor = usuarioCon(Role::Owner);
    $rep = User::factory()->create();
    $suspendido = User::factory()->create(['suspended_at' => now()]);
    $estudiante = Estudiante::factory()->create();
    $estudiante->representantes()->attach($rep->id, ['parentesco' => Parentesco::Madre->value, 'principal' => true]);
    $estudiante->representantes()->attach($suspendido->id, ['parentesco' => Parentesco::Padre->value, 'principal' => false]);

    $periodo = PeriodoEscolar::create([
        'nombre' => '2026-2027',
        'fecha_inicio' => '2026-09-01',
        'fecha_fin' => '2027-07-31',
        'estado' => EstadoPeriodo::Activo,
    ]);
    $plan = PlanEstudio::create([
        'nombre' => 'Primaria',
        'codigo_ministerio' => 'PRI-01',
        'nivel' => NivelEducativo::Primaria,
        'escala' => EscalaEvaluacion::Literal,
    ]);
    $grado = Grado::create(['plan_estudio_id' => $plan->id, 'nombre' => '1.º Grado', 'nombre_corto' => '1°', 'orden' => 1]);
    $seccion = Seccion::create([
        'periodo_escolar_id' => $periodo->id,
        'grado_id' => $grado->id,
        'letra' => 'A',
    ]);
    $inscripcion = Inscripcion::create([
        'periodo_escolar_id' => $periodo->id,
        'seccion_id' => $seccion->id,
        'estudiante_id' => $estudiante->id,
        'estado' => EstadoInscripcion::Activa,
        'fecha_inscripcion' => '2026-09-01',
    ]);
    $boleta = Boleta::create([
        'inscripcion_id' => $inscripcion->id,
        'seccion_id' => $seccion->id,
        'periodo_escolar_id' => $periodo->id,
        'lapso_hasta' => 1,
        'estado' => EstadoBoleta::Borrador,
        'archivo' => 'documentos/boletas/demo.pdf',
        'hash_datos' => str_repeat('a', 64),
        'generada_por' => $actor->id,
        'generada_at' => now(),
    ]);

    app(BoletaService::class)->publicarSeccion($actor, $seccion);
    // Volver a publicar no duplica notificación
    app(BoletaService::class)->publicarSeccion($actor, $seccion);
    app(BoletaService::class)->publicarBoleta($actor, $boleta->fresh());

    Notification::assertSentToTimes($rep, BoletaPublicadaNotification::class, 1);
    Notification::assertNotSentTo($suspendido, BoletaPublicadaNotification::class);
});

test('pagos: reportar, verificar y rechazar envían las notificaciones esperadas', function () {
    Notification::fake();

    $owner = usuarioCon(Role::Owner);
    $verificador = User::factory()->create();
    $verificador->givePermissionTo(Permission::FinanzasPagoVerificar);
    $rep = usuarioCon(Role::Representante);

    TasaCambio::create([
        'moneda_origen' => 'USD',
        'moneda_destino' => 'VES',
        'tasa_x10000' => 500000,
        'fecha_valor' => now()->toDateString(),
        'fuente' => 'manual',
    ]);

    $cuenta = CuentaBancaria::create([
        'banco_codigo' => '0102',
        'banco_nombre' => 'Banco de Venezuela',
        'titular' => 'Colegio Demo',
        'rif_titular' => 'J-12345678-9',
        'numero_cuenta' => '01020123456789012345',
        'tipo_cuenta' => 'corriente',
        'acepta_transferencia' => true,
        'acepta_pago_movil' => true,
        'pago_movil_telefono' => '04121234567',
        'pago_movil_documento' => 'J-12345678-9',
        'parser_formato' => 'bdv',
        'activa' => true,
    ]);

    $pago = app(MisPagosService::class)->reportar($rep, [
        'cuenta_bancaria_id' => $cuenta->id,
        'metodo' => MetodoPago::PagoMovil->value,
        'banco_origen_codigo' => '0105',
        'referencia' => '12345678',
        'monto_ves' => '500.00',
        'fecha_pago' => now()->toDateString(),
    ]);

    Notification::assertSentTo($owner, PagoReportadoNotification::class);
    Notification::assertSentTo($verificador, PagoReportadoNotification::class);
    Notification::assertNotSentTo($rep, PagoReportadoNotification::class);

    app(PagoAcreditacionService::class)->acreditar($pago, TipoVerificacionPago::Manual, null, $owner, false);
    Notification::assertSentTo($rep, PagoVerificadoNotification::class);

    $pago2 = PagoReportado::create([
        'representante_id' => $rep->id,
        'cuenta_bancaria_id' => $cuenta->id,
        'metodo' => MetodoPago::Transferencia,
        'banco_origen_codigo' => '0102',
        'referencia' => '99887766',
        'referencia_normalizada' => '99887766',
        'monto_ves_centavos' => 25000,
        'fecha_pago' => now()->toDateString(),
        'estado' => 'pendiente',
    ]);

    app(PagoAdminService::class)->rechazar($pago2, 'No se ubicó en el banco', $verificador);
    Notification::assertSentTo($rep, PagoRechazadoNotification::class);
});

test('deuda individual y lote masivo consolidan DeudaCreadaNotification y emiten TrabajoActualizado', function () {
    Notification::fake();
    Event::fake([TrabajoActualizado::class]);

    $actor = usuarioCon(Role::Owner);
    $rep = User::factory()->create();
    $est1 = Estudiante::factory()->create(['becado' => false]);
    $est2 = Estudiante::factory()->create(['becado' => false]);
    $est1->representantes()->attach($rep->id, ['parentesco' => Parentesco::Madre->value, 'principal' => true]);
    $est2->representantes()->attach($rep->id, ['parentesco' => Parentesco::Madre->value, 'principal' => true]);

    $periodo = PeriodoEscolar::create([
        'nombre' => '2026-2027',
        'fecha_inicio' => '2026-09-01',
        'fecha_fin' => '2027-07-31',
        'estado' => EstadoPeriodo::Activo,
    ]);
    $periodo->lapsos()->create([
        'numero' => 1,
        'nombre' => '1.º Lapso',
        'fecha_inicio' => '2026-09-01',
        'fecha_fin' => '2026-12-15',
        'estado' => EstadoLapso::Activo,
    ]);
    $plan = PlanEstudio::create([
        'nombre' => 'Primaria',
        'codigo_ministerio' => 'PRI-01',
        'nivel' => NivelEducativo::Primaria,
        'escala' => EscalaEvaluacion::Literal,
    ]);
    $grado = Grado::create(['plan_estudio_id' => $plan->id, 'nombre' => '1.º Grado', 'nombre_corto' => '1°', 'orden' => 1]);
    $seccion = Seccion::create([
        'periodo_escolar_id' => $periodo->id,
        'grado_id' => $grado->id,
        'letra' => 'A',
    ]);
    Inscripcion::create(['periodo_escolar_id' => $periodo->id, 'seccion_id' => $seccion->id, 'estudiante_id' => $est1->id, 'estado' => EstadoInscripcion::Activa, 'fecha_inscripcion' => '2026-09-01']);
    Inscripcion::create(['periodo_escolar_id' => $periodo->id, 'seccion_id' => $seccion->id, 'estudiante_id' => $est2->id, 'estado' => EstadoInscripcion::Activa, 'fecha_inscripcion' => '2026-09-01']);

    app(DeudaService::class)->crearIndividual([
        'periodo_escolar_id' => $periodo->id,
        'estudiante_id' => $est1->id,
        'representante_id' => $rep->id,
        'tipo' => TipoConcepto::Otro->value,
        'descripcion' => 'Carnet escolar',
        'moneda' => Moneda::Usd->value,
        'monto' => '10.00',
        'fecha_emision' => now()->toDateString(),
        'fecha_vencimiento' => now()->addDays(5)->toDateString(),
    ], $actor);

    Notification::assertSentToTimes($rep, DeudaCreadaNotification::class, 1);

    Notification::fake();
    $lote = DeudaLote::create([
        'periodo_escolar_id' => $periodo->id,
        'origen' => OrigenLoteFinanza::Manual,
        'tipo' => TipoConcepto::Mensualidad,
        'descripcion' => 'Mensualidad Enero 2027',
        'mes_correspondiente' => '2027-01',
        'moneda' => Moneda::Usd,
        'monto_centavos' => 2500,
        'fecha_emision' => now()->toDateString(),
        'fecha_vencimiento' => now()->addDays(5)->toDateString(),
        'alcance' => ['tipo' => 'periodo', 'omitir_becados' => true, 'auto_cobrar_monedero' => false],
        'estado' => EstadoLoteFinanza::Pendiente,
        'solicitado_por' => $actor->id,
    ]);

    app(LoteDeudaService::class)->procesarLote($lote->load('solicitadoPor'));

    // 2 estudiantes del mismo representante → 1 sola notificación consolidada ($50.00)
    Notification::assertSentToTimes($rep, DeudaCreadaNotification::class, 1);
    Notification::assertSentTo($rep, DeudaCreadaNotification::class, fn (DeudaCreadaNotification $n) => $n->cantidad === 2 && $n->monto === '50.00');
    Notification::assertSentTo($actor, TrabajoFinalizadoNotification::class);
    Event::assertDispatched(TrabajoActualizado::class, fn (TrabajoActualizado $e) => $e->tipo === 'deuda_lote' && $e->enCurso === false);
});
