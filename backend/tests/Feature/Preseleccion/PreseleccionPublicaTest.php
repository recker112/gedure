<?php

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Permission;
use App\Enums\Preseleccion\EstadoSolicitud;
use App\Enums\Role;
use App\Mail\Preseleccion\SolicitudRecibidaMail;
use App\Models\Academico\Grado;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Preseleccion\Convocatoria;
use App\Models\Preseleccion\ConvocatoriaCupo;
use App\Models\Preseleccion\SolicitudPreseleccion;
use App\Notifications\Preseleccion\SolicitudPreseleccionRecibidaNotification;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;

function payloadSolicitudPublica(int $gradoId, array $overrides = []): array
{
    return array_merge([
        'grado_id' => $gradoId,
        'aspirante_nacionalidad' => 'V',
        'aspirante_cedula' => null,
        'aspirante_nombres' => 'Lucía',
        'aspirante_apellidos' => 'Pérez',
        'aspirante_fecha_nacimiento' => '2019-05-12',
        'aspirante_sexo' => 'F',
        'aspirante_estado_nacimiento' => 'Aragua',
        'aspirante_lugar_nacimiento' => 'Turmero',
        'aspirante_direccion' => 'Calle Bolívar, sector Centro, casa 12',
        'representante_cedula' => 'V-12.345.678',
        'representante_nombre' => 'Ana Pérez',
        'representante_email' => 'ANA.PEREZ@EJEMPLO.TEST',
        'representante_telefono' => '0412 123 45 67',
        'parentesco' => 'madre',
    ], $overrides);
}

describe('convocatoria pública activa', function () {
    test('devuelve null cuando no hay convocatoria abierta', function () {
        Convocatoria::factory()->create();

        $this->getJson('/api/v1/publico/preseleccion/activa')
            ->assertOk()
            ->assertJsonPath('data', null);
    });

    test('devuelve solo grados activos sin conteos internos y marca acepta_solicitudes según fechas', function () {
        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $primaria = PlanEstudio::factory()->primaria()->create(['nombre' => 'Primaria']);
        $media = PlanEstudio::factory()->create(['nombre' => 'Telemática']);
        $gradoPrimaria = Grado::factory()->for($primaria, 'planEstudio')->create(['orden' => 1, 'nombre' => '1.er Grado']);
        $gradoMedia = Grado::factory()->for($media, 'planEstudio')->create(['orden' => 1, 'nombre' => '1.er Año']);
        $gradoOculto = Grado::factory()->for($media, 'planEstudio')->create(['orden' => 2, 'nombre' => '2.º Año']);

        $convocatoria = Convocatoria::factory()->abierta()->create([
            'periodo_escolar_id' => $periodo->id,
            'fecha_inicio' => now(config('app.school_timezone'))->addDays(3)->toDateString(),
            'fecha_fin' => now(config('app.school_timezone'))->addDays(20)->toDateString(),
        ]);

        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $gradoPrimaria->id, 'cupos' => 20, 'activo' => true]);
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $gradoMedia->id, 'cupos' => 25, 'activo' => true]);
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $gradoOculto->id, 'cupos' => 25, 'activo' => false]);

        $res = $this->getJson('/api/v1/publico/preseleccion/activa')
            ->assertOk()
            ->assertJsonPath('data.id', $convocatoria->id)
            ->assertJsonPath('data.acepta_solicitudes', false)
            ->assertJsonCount(2, 'data.grados');

        $grados = $res->json('data.grados');
        expect($grados[0]['requiere_cedula_aspirante'])->toBeFalse()
            ->and($grados[1]['requiere_cedula_aspirante'])->toBeTrue()
            ->and($res->json('data'))->not->toHaveKeys(['total_solicitudes', 'pendientes_count', 'aceptadas_count']);
    });
});

describe('registro público de solicitudes', function () {
    test('permite postular en Primaria sin cédula y genera correlativo, normalización, correo y notificación', function () {
        Mail::fake();
        Notification::fake();

        $owner = usuarioCon(Role::Owner);
        $revisor = usuarioCon(Permission::PreseleccionSolicitudRevisar);
        $soloLector = usuarioCon(Permission::PreseleccionSolicitudShow);
        $representante = usuarioCon(Role::Representante);

        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $primaria = PlanEstudio::factory()->primaria()->create();
        $grado = Grado::factory()->for($primaria, 'planEstudio')->create(['orden' => 1, 'nombre' => '1.er Grado']);
        $convocatoria = Convocatoria::factory()->abierta()->create(['periodo_escolar_id' => $periodo->id]);
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $grado->id, 'activo' => true]);

        $anio = now(config('app.school_timezone'))->year;

        $res1 = $this->postJson('/api/v1/publico/preseleccion/solicitudes', payloadSolicitudPublica($grado->id))
            ->assertCreated()
            ->assertJsonPath('data.codigo', "PRE-{$anio}-0001");

        $solicitud1 = SolicitudPreseleccion::query()->where('codigo', $res1->json('data.codigo'))->firstOrFail();
        expect($solicitud1->aspirante_cedula)->toBeNull()
            ->and($solicitud1->representante_cedula)->toBe('12345678')
            ->and($solicitud1->representante_email)->toBe('ana.perez@ejemplo.test')
            ->and($solicitud1->representante_telefono)->toBe('0412-1234567')
            ->and($solicitud1->estado)->toBe(EstadoSolicitud::Pendiente);

        Mail::assertQueued(SolicitudRecibidaMail::class, fn (SolicitudRecibidaMail $mail) => $mail->hasTo('ana.perez@ejemplo.test') && $mail->codigo === "PRE-{$anio}-0001");

        Notification::assertSentTo($owner, SolicitudPreseleccionRecibidaNotification::class);
        Notification::assertSentTo($revisor, SolicitudPreseleccionRecibidaNotification::class);
        Notification::assertNotSentTo($soloLector, SolicitudPreseleccionRecibidaNotification::class);
        Notification::assertNotSentTo($representante, SolicitudPreseleccionRecibidaNotification::class);

        $this->postJson('/api/v1/publico/preseleccion/solicitudes', payloadSolicitudPublica($grado->id, [
            'aspirante_cedula' => 'V-11.234.567.890',
        ]))->assertCreated()
            ->assertJsonPath('data.codigo', "PRE-{$anio}-0002");
    });

    test('exige cédula del aspirante en Media Técnica y bloquea duplicados activos en la misma convocatoria', function () {
        Mail::fake();
        Notification::fake();

        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $media = PlanEstudio::factory()->create();
        $grado = Grado::factory()->for($media, 'planEstudio')->create(['orden' => 1, 'nombre' => '1.er Año']);
        $convocatoria = Convocatoria::factory()->abierta()->create(['periodo_escolar_id' => $periodo->id]);
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $grado->id, 'activo' => true]);

        // Falta cédula en Media Técnica
        $this->postJson('/api/v1/publico/preseleccion/solicitudes', payloadSolicitudPublica($grado->id))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['aspirante_cedula']);

        // Primera solicitud válida
        $this->postJson('/api/v1/publico/preseleccion/solicitudes', payloadSolicitudPublica($grado->id, [
            'aspirante_cedula' => 'V-30.123.456',
        ]))->assertCreated();

        // Duplicada activa
        $this->postJson('/api/v1/publico/preseleccion/solicitudes', payloadSolicitudPublica($grado->id, [
            'aspirante_cedula' => '30123456',
        ]))->assertStatus(422);

        // Si la anterior fue rechazada, permite volver a postular
        SolicitudPreseleccion::query()
            ->where('aspirante_cedula', '30123456')
            ->update(['estado' => EstadoSolicitud::Rechazada->value]);

        $this->postJson('/api/v1/publico/preseleccion/solicitudes', payloadSolicitudPublica($grado->id, [
            'aspirante_cedula' => '30123456',
        ]))->assertCreated();
    });

    test('rechaza postulaciones sin convocatoria abierta, fuera de fechas o en grado no habilitado', function () {
        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $primaria = PlanEstudio::factory()->primaria()->create();
        $gradoActivo = Grado::factory()->for($primaria, 'planEstudio')->create(['orden' => 1]);
        $gradoInactivo = Grado::factory()->for($primaria, 'planEstudio')->create(['orden' => 2]);

        // Sin convocatoria abierta
        $this->postJson('/api/v1/publico/preseleccion/solicitudes', payloadSolicitudPublica($gradoActivo->id))
            ->assertStatus(422);

        $convocatoria = Convocatoria::factory()->abierta()->create([
            'periodo_escolar_id' => $periodo->id,
            'fecha_inicio' => now(config('app.school_timezone'))->subDays(10)->toDateString(),
            'fecha_fin' => now(config('app.school_timezone'))->subDay()->toDateString(),
        ]);
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $gradoActivo->id, 'activo' => true]);

        // Fuera de ventana de fechas
        $this->postJson('/api/v1/publico/preseleccion/solicitudes', payloadSolicitudPublica($gradoActivo->id))
            ->assertStatus(422);

        // Dentro de ventana pero grado no habilitado
        $convocatoria->update(['fecha_fin' => now(config('app.school_timezone'))->addDays(5)->toDateString()]);
        $this->postJson('/api/v1/publico/preseleccion/solicitudes', payloadSolicitudPublica($gradoInactivo->id))
            ->assertStatus(422);
    });

    test('descarta silenciosamente envíos con el honeypot website', function () {
        Mail::fake();
        Notification::fake();

        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $primaria = PlanEstudio::factory()->primaria()->create();
        $grado = Grado::factory()->for($primaria, 'planEstudio')->create();
        $convocatoria = Convocatoria::factory()->abierta()->create(['periodo_escolar_id' => $periodo->id]);
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $grado->id, 'activo' => true]);

        $this->postJson('/api/v1/publico/preseleccion/solicitudes', payloadSolicitudPublica($grado->id, [
            'website' => 'https://spam.example',
        ]))->assertOk()
            ->assertJsonPath('data', null);

        expect(SolicitudPreseleccion::query()->count())->toBe(0);
        Mail::assertNothingQueued();
        Notification::assertNothingSent();
    });

    test('aplica rate limit de 5 peticiones por minuto en el envío público', function () {
        Mail::fake();
        Notification::fake();

        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $primaria = PlanEstudio::factory()->primaria()->create();
        $grado = Grado::factory()->for($primaria, 'planEstudio')->create();
        $convocatoria = Convocatoria::factory()->abierta()->create(['periodo_escolar_id' => $periodo->id]);
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $grado->id, 'activo' => true]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/publico/preseleccion/solicitudes', payloadSolicitudPublica($grado->id, [
                'website' => 'bot',
            ]))->assertOk();
        }

        $this->postJson('/api/v1/publico/preseleccion/solicitudes', payloadSolicitudPublica($grado->id, [
            'website' => 'bot',
        ]))->assertStatus(429);
    });
});

describe('consulta pública de estado', function () {
    test('retorna el estado y la cita sin exponer datos internos ni de contacto', function () {
        $solicitud = SolicitudPreseleccion::factory()->citada()->create([
            'codigo' => 'PRE-2026-0042',
            'representante_cedula' => '15123456',
            'observaciones_internas' => 'Nota secreta de administración',
        ]);

        $res = $this->postJson('/api/v1/publico/preseleccion/consultar', [
            'codigo' => ' pre-2026-0042 ',
            'representante_cedula' => 'V-15.123.456',
        ])->assertOk()
            ->assertJsonPath('data.codigo', 'PRE-2026-0042')
            ->assertJsonPath('data.estado', EstadoSolicitud::Citado->value)
            ->assertJsonPath('data.cita_lugar', $solicitud->cita_lugar)
            ->assertJsonPath('data.mensaje_representante', $solicitud->mensaje_representante);

        expect($res->json('data'))->not->toHaveKeys([
            'observaciones_internas',
            'representante_email',
            'representante_telefono',
            'representante_direccion',
            'aspirante_direccion',
        ]);
    });

    test('responde 404 genérico cuando código y cédula no coinciden', function () {
        SolicitudPreseleccion::factory()->create([
            'codigo' => 'PRE-2026-0043',
            'representante_cedula' => '15123456',
        ]);

        $this->postJson('/api/v1/publico/preseleccion/consultar', [
            'codigo' => 'PRE-2026-0043',
            'representante_cedula' => 'V-99.999.999',
        ])->assertNotFound();

        $this->postJson('/api/v1/publico/preseleccion/consultar', [
            'codigo' => 'PRE-2026-9999',
            'representante_cedula' => 'V-15.123.456',
        ])->assertNotFound();
    });
});
