<?php

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Comunicacion\EstadoComunicado;
use App\Enums\Comunicacion\PrioridadComunicado;
use App\Enums\Comunicacion\TipoAudiencia;
use App\Enums\QueueName;
use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Events\Comunicacion\TrabajoActualizado;
use App\Jobs\Comunicacion\EnviarComunicado;
use App\Mail\Comunicacion\ComunicadoMail;
use App\Models\Academico\Asignacion;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Materia;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Comunicacion\Comunicado;
use App\Models\Comunicacion\ComunicadoLectura;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Notifications\Comunicacion\ComunicadoPublicadoNotification;
use App\Notifications\Sistema\TrabajoFinalizadoNotification;
use App\Services\Comunicacion\ComunicadoAudienciaService;
use Illuminate\Mail\SendQueuedMailable;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;

test('rechaza acceso administrativo sin permisos comunicacion.comunicado.*', function () {
    $rep = usuarioCon(Role::Representante);
    conToken(tokenDefinitivo($rep));

    $this->getJson('/api/v1/comunicacion/comunicados')->assertForbidden();
    $this->postJson('/api/v1/comunicacion/comunicados', [
        'titulo' => 'Aviso',
        'cuerpo' => 'Contenido',
        'prioridad' => PrioridadComunicado::Normal->value,
        'audiencia_tipo' => TipoAudiencia::Todos->value,
    ])->assertForbidden();
    $this->postJson('/api/v1/comunicacion/comunicados/preview-audiencia', [
        'audiencia_tipo' => TipoAudiencia::Todos->value,
    ])->assertForbidden();
});

test('preview de audiencia resuelve todos, roles, plan, grado y seccion sin duplicados ni inactivos', function () {
    $admin = usuarioCon(Role::Admin);
    $profGuia = usuarioCon(Role::Profesor);
    $profAsig = usuarioCon(Role::Profesor);
    $repA = usuarioCon(Role::Representante);
    $repB = usuarioCon(Role::Representante);

    // Usuarios no elegibles
    $suspendido = usuarioCon(Role::Representante);
    $suspendido->forceFill(['suspended_at' => now()])->save();
    $pendiente = User::factory()->create(['activated_at' => null]);
    $pendiente->assignRole(Role::Representante);
    $baja = usuarioCon(Role::Representante);
    $baja->delete();

    $periodo = PeriodoEscolar::factory()->activo()->create();
    $planA = PlanEstudio::factory()->create();
    $planB = PlanEstudio::factory()->create();
    $gradoA = Grado::factory()->create(['plan_estudio_id' => $planA->id, 'orden' => 1, 'nombre' => '1er Año', 'nombre_corto' => '1°']);
    $gradoB = Grado::factory()->create(['plan_estudio_id' => $planB->id, 'orden' => 1, 'nombre' => '1er Grado', 'nombre_corto' => '1G']);
    $seccionA = Seccion::factory()->create([
        'periodo_escolar_id' => $periodo->id,
        'grado_id' => $gradoA->id,
        'letra' => 'A',
        'docente_guia_id' => $profGuia->id,
    ]);
    $seccionB = Seccion::factory()->create([
        'periodo_escolar_id' => $periodo->id,
        'grado_id' => $gradoB->id,
        'letra' => 'B',
    ]);
    $materia = Materia::factory()->create();
    Asignacion::create([
        'seccion_id' => $seccionA->id,
        'materia_id' => $materia->id,
        'profesor_id' => $profAsig->id,
    ]);

    $estA = Estudiante::factory()->create();
    $estA->representantes()->attach($repA->id, ['parentesco' => Parentesco::Madre->value, 'principal' => true]);
    $estA->representantes()->attach($suspendido->id, ['parentesco' => Parentesco::Padre->value, 'principal' => false]);
    Inscripcion::create([
        'periodo_escolar_id' => $periodo->id,
        'seccion_id' => $seccionA->id,
        'estudiante_id' => $estA->id,
        'estado' => EstadoInscripcion::Activa,
        'fecha_inscripcion' => now()->toDateString(),
    ]);

    // Segundo estudiante del mismo representante A en la misma sección: no debe duplicar
    $estA2 = Estudiante::factory()->create();
    $estA2->representantes()->attach($repA->id, ['parentesco' => Parentesco::Madre->value, 'principal' => true]);
    Inscripcion::create([
        'periodo_escolar_id' => $periodo->id,
        'seccion_id' => $seccionA->id,
        'estudiante_id' => $estA2->id,
        'estado' => EstadoInscripcion::Activa,
        'fecha_inscripcion' => now()->toDateString(),
    ]);

    $estB = Estudiante::factory()->create();
    $estB->representantes()->attach($repB->id, ['parentesco' => Parentesco::Padre->value, 'principal' => true]);
    Inscripcion::create([
        'periodo_escolar_id' => $periodo->id,
        'seccion_id' => $seccionB->id,
        'estudiante_id' => $estB->id,
        'estado' => EstadoInscripcion::Activa,
        'fecha_inscripcion' => now()->toDateString(),
    ]);

    conToken(tokenDefinitivo($admin));

    // Todos activos: admin, profGuia, profAsig, repA, repB = 5
    $this->postJson('/api/v1/comunicacion/comunicados/preview-audiencia', [
        'audiencia_tipo' => TipoAudiencia::Todos->value,
    ])->assertOk()->assertJsonPath('data.total', 5);

    // Por roles: profesores = 2
    $this->postJson('/api/v1/comunicacion/comunicados/preview-audiencia', [
        'audiencia_tipo' => TipoAudiencia::Roles->value,
        'audiencia_config' => ['roles' => [Role::Profesor->value]],
    ])->assertOk()->assertJsonPath('data.total', 2);

    // Por plan A (usa periodo activo): profGuia + profAsig + repA = 3
    $this->postJson('/api/v1/comunicacion/comunicados/preview-audiencia', [
        'audiencia_tipo' => TipoAudiencia::Plan->value,
        'audiencia_config' => ['plan_id' => $planA->id],
    ])->assertOk()->assertJsonPath('data.total', 3);

    // Por grado B: repB = 1
    $this->postJson('/api/v1/comunicacion/comunicados/preview-audiencia', [
        'audiencia_tipo' => TipoAudiencia::Grado->value,
        'audiencia_config' => ['grado_id' => $gradoB->id],
    ])->assertOk()->assertJsonPath('data.total', 1);

    // Por sección A: profGuia + profAsig + repA = 3
    $this->postJson('/api/v1/comunicacion/comunicados/preview-audiencia', [
        'audiencia_tipo' => TipoAudiencia::Seccion->value,
        'audiencia_config' => ['seccion_ids' => [$seccionA->id]],
    ])->assertOk()->assertJsonPath('data.total', 3);
});

test('CRUD, publicación 202 en cola events, ejecución de EnviarComunicado, correo opcional y cartelera', function () {
    Queue::fake();
    Notification::fake();
    Event::fake([TrabajoActualizado::class]);

    $admin = usuarioCon(Role::Admin);
    $rep = usuarioCon(Role::Representante);
    $prof = usuarioCon(Role::Profesor);

    conToken(tokenDefinitivo($admin));

    // Crear borrador dirigido a representantes con correo opcional
    $res = $this->postJson('/api/v1/comunicacion/comunicados', [
        'titulo' => 'Reunión general de representantes',
        'cuerpo' => '## Convocatoria\n\nAsistencia **obligatoria** el viernes.',
        'prioridad' => PrioridadComunicado::Importante->value,
        'audiencia_tipo' => TipoAudiencia::Roles->value,
        'audiencia_config' => ['roles' => [Role::Representante->value]],
        'enviar_correo' => true,
    ])->assertCreated();

    $id = $res->json('data.id');
    expect($res->json('data.estado'))->toBe(EstadoComunicado::Borrador->value);

    // Editar en borrador
    $this->putJson("/api/v1/comunicacion/comunicados/{$id}", [
        'titulo' => 'Reunión general actualizada',
        'cuerpo' => 'Texto actualizado.',
        'prioridad' => PrioridadComunicado::Urgente->value,
        'audiencia_tipo' => TipoAudiencia::Roles->value,
        'audiencia_config' => ['roles' => [Role::Representante->value]],
        'enviar_correo' => true,
    ])->assertOk()->assertJsonPath('data.titulo', 'Reunión general actualizada');

    // Publicar devuelve 202 y despacha EnviarComunicado en cola events
    $this->postJson("/api/v1/comunicacion/comunicados/{$id}/publicar")
        ->assertStatus(202)
        ->assertJsonPath('data.estado', EstadoComunicado::Enviando->value)
        ->assertJsonPath('data.total_destinatarios', 1);

    Queue::assertPushedOn(QueueName::Events->value, EnviarComunicado::class, fn ($job) => $job->comunicadoId === $id);

    // No se puede editar ni eliminar mientras está enviando
    $this->putJson("/api/v1/comunicacion/comunicados/{$id}", [
        'titulo' => 'Cambio bloqueado',
        'cuerpo' => 'No permitido.',
        'prioridad' => PrioridadComunicado::Normal->value,
        'audiencia_tipo' => TipoAudiencia::Todos->value,
    ])->assertUnprocessable();

    $this->deleteJson("/api/v1/comunicacion/comunicados/{$id}")->assertUnprocessable();

    // Ejecutar job manualmente
    $job = new EnviarComunicado($id, $admin->id);
    $job->handle(app(ComunicadoAudienciaService::class));

    $comunicado = Comunicado::query()->findOrFail($id);
    expect($comunicado->estado)->toBe(EstadoComunicado::Publicado)
        ->and($comunicado->enviados_count)->toBe(1)
        ->and($comunicado->total_destinatarios)->toBe(1);

    expect(ComunicadoLectura::query()->where('comunicado_id', $id)->where('user_id', $rep->id)->exists())->toBeTrue();
    Notification::assertSentTo($rep, ComunicadoPublicadoNotification::class);
    Notification::assertNotSentTo($prof, ComunicadoPublicadoNotification::class);
    Notification::assertSentTo($admin, TrabajoFinalizadoNotification::class);
    Queue::assertPushedOn(QueueName::Emails->value, SendQueuedMailable::class, fn ($j) => $j->mailable instanceof ComunicadoMail);
    Event::assertDispatched(TrabajoActualizado::class, fn ($e) => $e->tipo === 'comunicado' && $e->enCurso === false);

    // Seguimiento de lecturas (pendiente)
    $this->getJson("/api/v1/comunicacion/comunicados/{$id}/lecturas?estado=pendiente")
        ->assertOk()
        ->assertJsonPath('meta.total', 1);

    // Profesor no es destinatario → 404 en cartelera
    conToken(tokenDefinitivo($prof));
    $this->getJson('/api/v1/comunicacion/cartelera/comunicados')
        ->assertOk()
        ->assertJsonPath('meta.total', 0);
    $this->getJson("/api/v1/comunicacion/cartelera/comunicados/{$id}")->assertNotFound();

    // Representante sí es destinatario y abrirlo marca leido_at
    conToken(tokenDefinitivo($rep));
    $this->getJson('/api/v1/comunicacion/cartelera/comunicados?solo_no_leidos=1')
        ->assertOk()
        ->assertJsonPath('meta.total', 1);

    $detalle = $this->getJson("/api/v1/comunicacion/cartelera/comunicados/{$id}")->assertOk();
    expect($detalle->json('data.leido_at'))->not->toBeNull();

    // Ahora lecturas=leido refleja 1 y ya no aparece como no leído
    conToken(tokenDefinitivo($admin));
    $this->getJson("/api/v1/comunicacion/comunicados/{$id}/lecturas?estado=leido")
        ->assertOk()
        ->assertJsonPath('meta.total', 1);

    // Archivar y luego eliminar
    $this->postJson("/api/v1/comunicacion/comunicados/{$id}/archivar")
        ->assertOk()
        ->assertJsonPath('data.estado', EstadoComunicado::Archivado->value);

    $this->deleteJson("/api/v1/comunicacion/comunicados/{$id}")->assertOk();
});

test('no encola ComunicadoMail cuando enviar_correo es false', function () {
    Mail::fake();
    Notification::fake();

    $admin = usuarioCon(Role::Admin);
    $rep = usuarioCon(Role::Representante);

    $comunicado = Comunicado::create([
        'titulo' => 'Solo in-app',
        'cuerpo' => 'Contenido',
        'prioridad' => PrioridadComunicado::Normal,
        'estado' => EstadoComunicado::Enviando,
        'audiencia_tipo' => TipoAudiencia::Roles,
        'audiencia_config' => ['roles' => [Role::Representante->value]],
        'enviar_correo' => false,
        'total_destinatarios' => 1,
        'creado_por' => $admin->id,
    ]);

    (new EnviarComunicado($comunicado->id, $admin->id))->handle(app(ComunicadoAudienciaService::class));

    Notification::assertSentTo($rep, ComunicadoPublicadoNotification::class);
    Mail::assertNothingQueued();
});
