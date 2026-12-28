<?php

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Permission;
use App\Enums\Preseleccion\EstadoSolicitud;
use App\Enums\Role;
use App\Enums\Usuarios\TipoActividad;
use App\Mail\Preseleccion\SolicitudAceptadaMail;
use App\Mail\Usuarios\ActivacionCuentaMail;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Preseleccion\Convocatoria;
use App\Models\Preseleccion\ConvocatoriaCupo;
use App\Models\Preseleccion\SolicitudPreseleccion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Illuminate\Support\Facades\Mail;

describe('aceptación atómica de solicitudes', function () {
    test('crea representante con activación, estudiante principal, inscripción opcional y trazabilidad', function () {
        Mail::fake();

        // Usuario con SOLO preseleccion.solicitud.aceptar (no admin/owner, valida que no choca con GrantGuard)
        $aceptador = usuarioCon(Permission::PreseleccionSolicitudAceptar);
        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $grado = Grado::factory()->create();
        $seccion = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado->id,
            'letra' => 'A',
            'activa' => true,
        ]);
        $convocatoria = Convocatoria::factory()->abierta()->create(['periodo_escolar_id' => $periodo->id]);
        ConvocatoriaCupo::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'cupos' => 5,
            'activo' => true,
        ]);

        $solicitud = SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'aspirante_cedula' => '32555666',
            'representante_cedula' => '17555666',
            'representante_email' => 'nuevo.rep@ejemplo.test',
            'estado' => EstadoSolicitud::Citado,
        ]);

        $res = comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}/aceptar", [
            'seccion_id' => $seccion->id,
            'enviar_activacion' => true,
            'mensaje_representante' => '¡Bienvenidos al plantel!',
        ])->assertOk()
            ->assertJsonPath('data.estado', EstadoSolicitud::Aceptada->value);

        $solicitud->refresh();
        $representante = User::query()->findOrFail($solicitud->representante_user_id);
        $estudiante = Estudiante::query()->findOrFail($solicitud->estudiante_id);
        $inscripcion = Inscripcion::query()->findOrFail($solicitud->inscripcion_id);

        expect($representante->username)->toBe('17555666')
            ->and($representante->hasRole(Role::Representante))->toBeTrue()
            ->and($representante->isActivated())->toBeFalse()
            ->and($estudiante->cedula)->toBe('32555666')
            ->and($estudiante->representantePrincipal()?->id)->toBe($representante->id)
            ->and($inscripcion->seccion_id)->toBe($seccion->id)
            ->and($inscripcion->estudiante_id)->toBe($estudiante->id)
            ->and($res->json('data.inscripcion.id'))->toBe($inscripcion->id);

        expect($representante->actividades()->pluck('tipo')->map->value->all())
            ->toContain(TipoActividad::CuentaCreada->value)
            ->toContain(TipoActividad::ActivacionEnviada->value)
            ->toContain(TipoActividad::EstudianteVinculado->value);

        Mail::assertQueued(ActivacionCuentaMail::class, fn (ActivacionCuentaMail $mail) => $mail->hasTo('nuevo.rep@ejemplo.test'));
        Mail::assertQueued(SolicitudAceptadaMail::class, fn (SolicitudAceptadaMail $mail) => $mail->hasTo('nuevo.rep@ejemplo.test') && $mail->cuentaNueva === true && $mail->activacionEnviada === true);
    });

    test('permite aceptar sin seccion_id y sin enviar correo de activación', function () {
        Mail::fake();

        $aceptador = usuarioCon(Permission::PreseleccionSolicitudAceptar);
        $convocatoria = Convocatoria::factory()->abierta()->create();
        $grado = Grado::factory()->create();
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $grado->id, 'activo' => true]);

        $solicitud = SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'aspirante_cedula' => '32666777',
            'representante_cedula' => '17666777',
            'representante_email' => 'sin.activacion@ejemplo.test',
        ]);

        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}/aceptar", [
            'enviar_activacion' => false,
        ])->assertOk()
            ->assertJsonPath('data.inscripcion', null);

        $solicitud->refresh();
        expect($solicitud->inscripcion_id)->toBeNull();

        Mail::assertNotQueued(ActivacionCuentaMail::class);
        Mail::assertQueued(SolicitudAceptadaMail::class, fn (SolicitudAceptadaMail $mail) => $mail->activacionEnviada === false);
    });

    test('reutiliza un representante existente activo y le agrega el rol si no lo tenía', function () {
        Mail::fake();

        $aceptador = usuarioCon(Permission::PreseleccionSolicitudAceptar);
        $profesor = usuarioCon(Role::Profesor);
        $convocatoria = Convocatoria::factory()->abierta()->create();
        $grado = Grado::factory()->create();
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $grado->id, 'activo' => true]);

        $solicitud = SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'aspirante_cedula' => '32777888',
            'representante_cedula' => $profesor->username,
            'representante_email' => $profesor->email,
        ]);

        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}/aceptar", [])
            ->assertOk()
            ->assertJsonPath('data.representante_user.id', $profesor->id);

        $profesor->refresh();
        expect($profesor->hasRole(Role::Representante))->toBeTrue()
            ->and($profesor->actividades()->where('tipo', TipoActividad::RolCambiado->value)->exists())->toBeTrue();

        Mail::assertNotQueued(ActivacionCuentaMail::class);
        Mail::assertQueued(SolicitudAceptadaMail::class, fn (SolicitudAceptadaMail $mail) => $mail->cuentaNueva === false);
    });

    test('rechaza representante suspendido, de baja o correo ocupado por otra cuenta con rollback', function () {
        $aceptador = usuarioCon(Permission::PreseleccionSolicitudAceptar);
        $convocatoria = Convocatoria::factory()->abierta()->create();
        $grado = Grado::factory()->create();
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $grado->id, 'activo' => true]);

        $suspendido = User::factory()->create(['username' => '14111222']);
        $suspendido->forceFill(['suspended_at' => now()])->save();

        $baja = User::factory()->create(['username' => '14222333']);
        $baja->delete();

        User::factory()->create(['username' => '14333444', 'email' => 'ya.existe@ejemplo.test']);

        $sSuspendido = SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'aspirante_cedula' => '33111001',
            'representante_cedula' => '14111222',
        ]);
        $sBaja = SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'aspirante_cedula' => '33111002',
            'representante_cedula' => '14222333',
        ]);
        $sCorreo = SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'aspirante_cedula' => '33111003',
            'representante_cedula' => '14999888',
            'representante_email' => 'ya.existe@ejemplo.test',
        ]);

        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$sSuspendido->id}/aceptar", [])->assertStatus(422);
        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$sBaja->id}/aceptar", [])->assertStatus(422);
        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$sCorreo->id}/aceptar", [])->assertStatus(422);

        expect(Estudiante::query()->whereIn('cedula', ['33111001', '33111002', '33111003'])->count())->toBe(0);
    });

    test('exige cédula del aspirante al aceptar, valida unicidad y controla cupo lleno con forzar_cupo', function () {
        Mail::fake();

        $aceptador = usuarioCon(Permission::PreseleccionSolicitudAceptar);
        $convocatoria = Convocatoria::factory()->abierta()->create();
        $grado = Grado::factory()->create();
        ConvocatoriaCupo::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'cupos' => 1,
            'activo' => true,
        ]);

        Estudiante::factory()->create(['cedula' => '34000001']);

        $sinCedula = SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'aspirante_cedula' => null,
        ]);

        // Falta cédula
        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$sinCedula->id}/aceptar", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['aspirante_cedula']);

        // Cédula ya existente en estudiantes
        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$sinCedula->id}/aceptar", [
            'aspirante_cedula' => '34000001',
        ])->assertStatus(422);

        // Aceptación válida completando cédula (ocupa el único cupo)
        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$sinCedula->id}/aceptar", [
            'aspirante_cedula' => 'V-34.000.002',
        ])->assertOk()
            ->assertJsonPath('data.aspirante_cedula', '34000002');

        // Segunda solicitud bloqueada por cupo lleno
        $segunda = SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'aspirante_cedula' => '34000003',
        ]);

        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$segunda->id}/aceptar", [])
            ->assertStatus(422);

        // Con forzar_cupo pasa y deja constancia en observaciones_internas
        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$segunda->id}/aceptar", [
            'forzar_cupo' => true,
        ])->assertOk();

        expect($segunda->fresh()->observaciones_internas)->toContain($aceptador->name);
    });

    test('revierte toda la transacción si la sección no corresponde o está inactiva y rechaza estados terminales', function () {
        $aceptador = usuarioCon(Permission::PreseleccionSolicitudAceptar);
        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $grado = Grado::factory()->create();
        $otroGrado = Grado::factory()->create();
        $convocatoria = Convocatoria::factory()->abierta()->create(['periodo_escolar_id' => $periodo->id]);
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $grado->id, 'activo' => true]);

        $seccionOtroGrado = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $otroGrado->id,
            'activa' => true,
        ]);
        $seccionInactiva = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado->id,
            'activa' => false,
        ]);

        $solicitud = SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'aspirante_cedula' => '35111222',
            'representante_cedula' => '15999000',
            'representante_email' => 'rollback@ejemplo.test',
        ]);

        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}/aceptar", [
            'seccion_id' => $seccionOtroGrado->id,
        ])->assertStatus(422);

        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}/aceptar", [
            'seccion_id' => $seccionInactiva->id,
        ])->assertStatus(422);

        expect(User::query()->where('username', '15999000')->exists())->toBeFalse()
            ->and(Estudiante::query()->where('cedula', '35111222')->exists())->toBeFalse()
            ->and($solicitud->fresh()->estado)->toBe(EstadoSolicitud::Pendiente);

        $rechazada = SolicitudPreseleccion::factory()->create(['estado' => EstadoSolicitud::Rechazada]);
        comoUsuario($aceptador)->postJson("/api/v1/preseleccion/solicitudes/{$rechazada->id}/aceptar", [])
            ->assertStatus(422);
    });
});
