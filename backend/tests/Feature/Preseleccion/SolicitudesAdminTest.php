<?php

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Permission;
use App\Enums\Preseleccion\EstadoSolicitud;
use App\Mail\Preseleccion\SolicitudCitadaMail;
use App\Mail\Preseleccion\SolicitudEstadoActualizadoMail;
use App\Mail\Preseleccion\SolicitudRechazadaMail;
use App\Models\Academico\Grado;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Preseleccion\Convocatoria;
use App\Models\Preseleccion\ConvocatoriaCupo;
use App\Models\Preseleccion\SolicitudPreseleccion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Illuminate\Support\Facades\Mail;
use OpenSpout\Reader\XLSX\Reader;

describe('autorización de solicitudes', function () {
    test('rechaza con 403 a usuarios sin permisos y separa show, revisar y aceptar', function () {
        $sinPermisos = usuarioCon();
        $lector = usuarioCon(Permission::PreseleccionSolicitudShow);
        $revisor = usuarioCon(Permission::PreseleccionSolicitudRevisar);
        $solicitud = SolicitudPreseleccion::factory()->create();

        comoUsuario($sinPermisos)->getJson('/api/v1/preseleccion/solicitudes')->assertForbidden();
        comoUsuario($sinPermisos)->getJson('/api/v1/preseleccion/solicitudes/exportar')->assertForbidden();
        comoUsuario($sinPermisos)->getJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}")->assertForbidden();

        comoUsuario($lector)->getJson('/api/v1/preseleccion/solicitudes')->assertOk();
        comoUsuario($lector)->getJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}")->assertOk();
        comoUsuario($lector)->patchJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}", [])->assertForbidden();
        comoUsuario($lector)->postJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}/estado", [])->assertForbidden();
        comoUsuario($lector)->postJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}/citar", [])->assertForbidden();
        comoUsuario($lector)->postJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}/rechazar", [])->assertForbidden();
        comoUsuario($lector)->postJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}/aceptar", [])->assertForbidden();
        comoUsuario($lector)->deleteJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}")->assertForbidden();

        // Revisar no concede aceptar
        comoUsuario($revisor)->postJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}/aceptar", [])->assertForbidden();
    });
});

describe('bandeja y detalle de solicitudes', function () {
    test('lista con filtros y devuelve resumen_estados independiente del filtro estado', function () {
        $lector = usuarioCon(Permission::PreseleccionSolicitudShow);
        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $planA = PlanEstudio::factory()->primaria()->create();
        $planB = PlanEstudio::factory()->create();
        $gradoA = Grado::factory()->for($planA, 'planEstudio')->create();
        $gradoB = Grado::factory()->for($planB, 'planEstudio')->create();
        $convocatoria = Convocatoria::factory()->abierta()->create(['periodo_escolar_id' => $periodo->id]);

        SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $gradoA->id,
            'aspirante_nombres' => 'Lucía',
            'estado' => EstadoSolicitud::Pendiente,
        ]);
        SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $gradoA->id,
            'aspirante_nombres' => 'Marcos',
            'estado' => EstadoSolicitud::ListaEspera,
        ]);
        SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $gradoB->id,
            'aspirante_nombres' => 'Elena',
            'estado' => EstadoSolicitud::Aceptada,
        ]);

        $res = comoUsuario($lector)
            ->getJson("/api/v1/preseleccion/solicitudes?convocatoria_id={$convocatoria->id}&plan_estudio_id={$planA->id}&estado=pendiente")
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.aspirante_nombres', 'Lucía')
            ->assertJsonPath('resumen_estados.pendiente', 1)
            ->assertJsonPath('resumen_estados.lista_espera', 1)
            ->assertJsonPath('resumen_estados.aceptada', 0);

        expect($res->json('resumen_estados'))->toHaveKeys(EstadoSolicitud::values());

        comoUsuario($lector)
            ->getJson("/api/v1/preseleccion/solicitudes?convocatoria_id={$convocatoria->id}&grado_id={$gradoB->id}&search=Elena")
            ->assertOk()
            ->assertJsonPath('meta.total', 1);
    });

    test('incluye coincidencias, secciones_disponibles y cupo_info en el detalle', function () {
        $lector = usuarioCon(Permission::PreseleccionSolicitudShow);
        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $grado = Grado::factory()->create();
        $convocatoria = Convocatoria::factory()->abierta()->create(['periodo_escolar_id' => $periodo->id]);
        ConvocatoriaCupo::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'cupos' => 10,
            'activo' => true,
        ]);

        $seccionActiva = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado->id,
            'letra' => 'A',
            'activa' => true,
        ]);
        Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado->id,
            'letra' => 'B',
            'activa' => false,
        ]);

        $repExistente = User::factory()->create(['username' => '18111222', 'email' => 'rep@ejemplo.test']);
        $otraCuenta = User::factory()->create(['username' => '19222333', 'email' => 'ocupado@ejemplo.test']);
        $estudiante = Estudiante::factory()->create(['cedula' => '32111222']);

        SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'estado' => EstadoSolicitud::Aceptada,
        ]);

        $solicitud = SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'aspirante_cedula' => '32111222',
            'representante_cedula' => '18111222',
            'representante_email' => 'ocupado@ejemplo.test',
        ]);

        comoUsuario($lector)->getJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}")
            ->assertOk()
            ->assertJsonPath('data.coincidencias.representante_existente.id', $repExistente->id)
            ->assertJsonPath('data.coincidencias.correo_en_otra_cuenta.id', $otraCuenta->id)
            ->assertJsonPath('data.coincidencias.estudiante_existente.id', $estudiante->id)
            ->assertJsonCount(1, 'data.secciones_disponibles')
            ->assertJsonPath('data.secciones_disponibles.0.id', $seccionActiva->id)
            ->assertJsonPath('data.cupo_info.cupos', 10)
            ->assertJsonPath('data.cupo_info.aceptadas', 1)
            ->assertJsonPath('data.cupo_info.disponible', 9);
    });
});

describe('revisión, citas, rechazo, eliminación y exportación', function () {
    test('edita datos antes de resolver y bloquea grado ajeno, duplicado activo y estado terminal', function () {
        $revisor = usuarioCon(Permission::PreseleccionSolicitudRevisar);
        $convocatoria = Convocatoria::factory()->abierta()->create();
        $grado1 = Grado::factory()->create();
        $grado2 = Grado::factory()->create();
        $gradoAjeno = Grado::factory()->create();

        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $grado1->id, 'activo' => true]);
        ConvocatoriaCupo::factory()->create(['convocatoria_id' => $convocatoria->id, 'grado_id' => $grado2->id, 'activo' => true]);

        SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado1->id,
            'aspirante_cedula' => '31000111',
            'estado' => EstadoSolicitud::EnRevision,
        ]);

        $solicitud = SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado1->id,
            'aspirante_cedula' => null,
            'estado' => EstadoSolicitud::Pendiente,
        ]);

        // Grado ajeno
        comoUsuario($revisor)->patchJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}", [
            'grado_id' => $gradoAjeno->id,
        ])->assertStatus(422);

        // Cédula duplicada activa
        comoUsuario($revisor)->patchJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}", [
            'aspirante_cedula' => 'V-31.000.111',
        ])->assertStatus(422);

        // Edición válida con normalización
        comoUsuario($revisor)->patchJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}", [
            'grado_id' => $grado2->id,
            'aspirante_cedula' => 'V-31.222.333',
            'representante_telefono' => '0414 555 66 77',
            'observaciones_internas' => 'Documentos revisados',
        ])->assertOk()
            ->assertJsonPath('data.grado_id', $grado2->id)
            ->assertJsonPath('data.aspirante_cedula', '31222333')
            ->assertJsonPath('data.representante_telefono', '0414-5556677')
            ->assertJsonPath('data.observaciones_internas', 'Documentos revisados');

        // Estado terminal no editable
        $solicitud->forceFill(['estado' => EstadoSolicitud::Cancelada])->save();
        comoUsuario($revisor)->patchJson("/api/v1/preseleccion/solicitudes/{$solicitud->id}", [
            'observaciones_internas' => 'Intento tardío',
        ])->assertStatus(422);
    });

    test('cambia estados, cita y rechaza enviando o suprimiendo correos según enviar_correo', function () {
        Mail::fake();

        $revisor = usuarioCon(Permission::PreseleccionSolicitudRevisar);
        $s1 = SolicitudPreseleccion::factory()->create(['representante_email' => 'cita@ejemplo.test']);
        $s2 = SolicitudPreseleccion::factory()->create(['representante_email' => 'rechazo@ejemplo.test']);
        $s3 = SolicitudPreseleccion::factory()->create();

        comoUsuario($revisor)->postJson("/api/v1/preseleccion/solicitudes/{$s1->id}/estado", [
            'estado' => EstadoSolicitud::ListaEspera->value,
            'observaciones_internas' => 'En espera de cupo',
        ])->assertOk()
            ->assertJsonPath('data.estado', EstadoSolicitud::ListaEspera->value);

        Mail::assertNotQueued(SolicitudEstadoActualizadoMail::class);

        comoUsuario($revisor)->postJson("/api/v1/preseleccion/solicitudes/{$s1->id}/estado", [
            'estado' => EstadoSolicitud::EnRevision->value,
            'mensaje_representante' => 'Estamos verificando tu expediente.',
            'enviar_correo' => true,
        ])->assertOk()
            ->assertJsonPath('data.estado', EstadoSolicitud::EnRevision->value);

        Mail::assertQueued(SolicitudEstadoActualizadoMail::class, function (SolicitudEstadoActualizadoMail $mail) use ($s1) {
            $html = $mail->render();

            return $mail->hasTo('cita@ejemplo.test')
                && $mail->estadoLabel === 'En revisión'
                && $mail->mensajeRepresentante === 'Estamos verificando tu expediente.'
                && str_contains($html, $s1->codigo)
                && str_contains($html, 'En revisión');
        });

        comoUsuario($revisor)->postJson("/api/v1/preseleccion/solicitudes/{$s1->id}/citar", [
            'cita_at' => now()->addDays(4)->toIso8601String(),
            'cita_lugar' => 'Dirección del plantel',
            'cita_notas' => 'Traer carpeta manila',
            'mensaje_representante' => 'Favor llegar 10 minutos antes',
            'enviar_correo' => true,
        ])->assertOk()
            ->assertJsonPath('data.estado', EstadoSolicitud::Citado->value)
            ->assertJsonPath('data.cita_lugar', 'Dirección del plantel');

        Mail::assertQueued(SolicitudCitadaMail::class, fn (SolicitudCitadaMail $mail) => $mail->hasTo('cita@ejemplo.test'));

        // Rechazo sin correo
        comoUsuario($revisor)->postJson("/api/v1/preseleccion/solicitudes/{$s2->id}/rechazar", [
            'mensaje_representante' => 'Sin disponibilidad de cupos en esta cohorte.',
            'enviar_correo' => false,
        ])->assertOk()
            ->assertJsonPath('data.estado', EstadoSolicitud::Rechazada->value);

        Mail::assertNotQueued(SolicitudRechazadaMail::class);

        // Rechazo con correo
        comoUsuario($revisor)->postJson("/api/v1/preseleccion/solicitudes/{$s3->id}/rechazar", [
            'mensaje_representante' => 'Documentación incompleta.',
            'enviar_correo' => true,
        ])->assertOk();

        Mail::assertQueued(SolicitudRechazadaMail::class, fn (SolicitudRechazadaMail $mail) => $mail->hasTo($s3->representante_email));

        // Terminal no transicionable
        comoUsuario($revisor)->postJson("/api/v1/preseleccion/solicitudes/{$s2->id}/estado", [
            'estado' => EstadoSolicitud::EnRevision->value,
        ])->assertStatus(422);
    });

    test('permite baja lógica de solicitudes no aceptadas y bloquea eliminar aceptadas', function () {
        $revisor = usuarioCon(Permission::PreseleccionSolicitudRevisar);
        $pendiente = SolicitudPreseleccion::factory()->create(['estado' => EstadoSolicitud::Pendiente]);
        $aceptada = SolicitudPreseleccion::factory()->create(['estado' => EstadoSolicitud::Aceptada]);

        comoUsuario($revisor)->deleteJson("/api/v1/preseleccion/solicitudes/{$pendiente->id}")->assertOk();
        expect(SolicitudPreseleccion::query()->find($pendiente->id))->toBeNull()
            ->and(SolicitudPreseleccion::withTrashed()->find($pendiente->id))->not->toBeNull();

        comoUsuario($revisor)->deleteJson("/api/v1/preseleccion/solicitudes/{$aceptada->id}")->assertStatus(422);
    });

    test('exporta solicitudes filtradas a un archivo xlsx legible con OpenSpout', function () {
        $lector = usuarioCon(Permission::PreseleccionSolicitudShow);
        $convocatoria = Convocatoria::factory()->abierta()->create();

        SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'codigo' => 'PRE-2026-0100',
            'aspirante_nombres' => 'Valeria',
            'estado' => EstadoSolicitud::Pendiente,
        ]);
        SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'codigo' => 'PRE-2026-0101',
            'aspirante_nombres' => 'Oculto',
            'estado' => EstadoSolicitud::Rechazada,
        ]);

        $response = comoUsuario($lector)
            ->get("/api/v1/preseleccion/solicitudes/exportar?convocatoria_id={$convocatoria->id}&estado=pendiente")
            ->assertOk();

        expect((string) $response->headers->get('content-type'))
            ->toContain('spreadsheetml.sheet');

        $tmp = tempnam(sys_get_temp_dir(), 'preseleccion_xlsx_');
        file_put_contents($tmp, $response->streamedContent());

        try {
            $reader = new Reader;
            $reader->open($tmp);
            $filas = [];
            foreach ($reader->getSheetIterator() as $sheet) {
                foreach ($sheet->getRowIterator() as $row) {
                    $filas[] = $row->toArray();
                }
            }
            $reader->close();
        } finally {
            @unlink($tmp);
        }

        expect($filas)->toHaveCount(2)
            ->and($filas[0][0])->toBe('Código')
            ->and($filas[1][0])->toBe('PRE-2026-0100')
            ->and($filas[1][7])->toBe('Valeria');
    });
});
