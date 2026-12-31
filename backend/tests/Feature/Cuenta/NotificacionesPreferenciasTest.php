<?php

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Academico\Grado;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Preseleccion\Convocatoria;
use App\Models\Preseleccion\ConvocatoriaCupo;
use App\Notifications\Comunicacion\SoporteRespondidoNotification;
use App\Notifications\Finanzas\PagoReportadoNotification;
use App\Notifications\Finanzas\PagoVerificadoNotification;
use Illuminate\Support\Facades\Mail;

describe('preferencias de notificaciones en /cuenta/notificaciones', function () {
    test('muestra solo las categorías correspondientes al rol y permisos de cada usuario', function () {
        $owner = usuarioCon(Role::Owner);
        $revisorPreseleccion = usuarioCon(Permission::PreseleccionSolicitudRevisar);
        $representante = usuarioCon(Role::Representante);

        $tiposOwner = collect(comoUsuario($owner)->getJson('/api/v1/cuenta/notificaciones')->assertOk()->json('data'))
            ->pluck('type')
            ->all();

        expect($tiposOwner)->toBe([
            'preseleccion_recibida',
            'pago_reportado',
            'soporte_creado',
            'trabajo_finalizado',
            'cuenta_activada',
            'comunicado_publicado',
        ]);

        $lectorUsuarios = usuarioCon(Permission::UsuariosUsuarioShow);
        $tiposLector = collect(comoUsuario($lectorUsuarios)->getJson('/api/v1/cuenta/notificaciones')->assertOk()->json('data'))
            ->pluck('type')
            ->all();

        expect($tiposLector)->toBe([
            'cuenta_activada',
            'comunicado_publicado',
        ]);

        $tiposRevisor = collect(comoUsuario($revisorPreseleccion)->getJson('/api/v1/cuenta/notificaciones')->assertOk()->json('data'))
            ->pluck('type')
            ->all();

        expect($tiposRevisor)->toBe([
            'preseleccion_recibida',
            'comunicado_publicado',
        ]);

        $tiposRep = collect(comoUsuario($representante)->getJson('/api/v1/cuenta/notificaciones')->assertOk()->json('data'))
            ->pluck('type')
            ->all();

        expect($tiposRep)->toBe([
            'comunicado_publicado',
            'boleta_publicada',
            'deuda_creada',
        ]);
    });

    test('guarda preferencias booleanas, ignora claves ajenas al usuario y rechaza claves desconocidas o no booleanas', function () {
        $revisor = usuarioCon(Permission::PreseleccionSolicitudRevisar);

        $res = comoUsuario($revisor)->putJson('/api/v1/cuenta/notificaciones', [
            'preferences' => [
                'preseleccion_recibida' => false,
                'comunicado_publicado' => false,
                'pago_reportado' => false, // válida en el catálogo, pero no disponible para este usuario
            ],
        ])->assertOk();

        $porTipo = collect($res->json('data'))->keyBy('type');
        expect($porTipo['preseleccion_recibida']['enabled'])->toBeFalse()
            ->and($porTipo['comunicado_publicado']['enabled'])->toBeFalse()
            ->and($revisor->fresh()->notification_preferences)->toBe([
                'preseleccion_recibida' => false,
                'comunicado_publicado' => false,
            ]);

        comoUsuario($revisor)->putJson('/api/v1/cuenta/notificaciones', [
            'preferences' => ['no_existe' => false],
        ])->assertStatus(422);

        comoUsuario($revisor)->putJson('/api/v1/cuenta/notificaciones', [
            'preferences' => ['preseleccion_recibida' => 'tal_vez'],
        ])->assertStatus(422);
    });
});

describe('filtrado real en GedureNotification::via()', function () {
    test('omite database y broadcast cuando el usuario desactiva una notificación configurable', function () {
        Mail::fake();

        $silenciado = usuarioCon(Permission::PreseleccionSolicitudRevisar);
        $activo = usuarioCon(Permission::PreseleccionSolicitudRevisar);

        comoUsuario($silenciado)->putJson('/api/v1/cuenta/notificaciones', [
            'preferences' => ['preseleccion_recibida' => false],
        ])->assertOk();

        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $primaria = PlanEstudio::factory()->primaria()->create();
        $grado = Grado::factory()->for($primaria, 'planEstudio')->create(['orden' => 1]);
        $convocatoria = Convocatoria::factory()->abierta()->create(['periodo_escolar_id' => $periodo->id]);
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $grado->id, 'activo' => true]);

        $this->postJson('/api/v1/publico/preseleccion/solicitudes', [
            'grado_id' => $grado->id,
            'aspirante_nacionalidad' => 'V',
            'aspirante_nombres' => 'Sofía',
            'aspirante_apellidos' => 'Gómez',
            'aspirante_fecha_nacimiento' => '2019-03-10',
            'aspirante_sexo' => 'F',
            'representante_cedula' => 'V-14.123.456',
            'representante_nombre' => 'Luis Gómez',
            'representante_email' => 'luis.gomez@ejemplo.test',
            'representante_telefono' => '0412-5551234',
            'parentesco' => 'padre',
        ])->assertCreated();

        expect($silenciado->fresh()->notifications()->count())->toBe(0)
            ->and($activo->fresh()->notifications()->count())->toBe(1);
    });

    test('silencia pago_reportado pero mantiene siempre activas las notificaciones no configurables', function () {
        $admin = usuarioCon(Permission::FinanzasPagoVerificar);
        $admin->forceFill(['notification_preferences' => ['pago_reportado' => false]])->save();

        $pagoReportado = new PagoReportadoNotification(1, 'Ana', '500,00', '123456');
        $pagoVerificado = new PagoVerificadoNotification(1, '123456', '20.00');
        $soporteRespondido = new SoporteRespondidoNotification(1, 'SOP-0001', 'Duda', 'resuelto');

        expect($pagoReportado->via($admin))->toBe([])
            ->and($pagoVerificado->via($admin))->toBe(['database', 'broadcast'])
            ->and($soporteRespondido->via($admin))->toBe(['database', 'broadcast']);
    });
});
