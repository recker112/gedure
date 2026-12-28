<?php

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Permission;
use App\Enums\Preseleccion\EstadoConvocatoria;
use App\Enums\Preseleccion\EstadoSolicitud;
use App\Models\Academico\Grado;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Preseleccion\Convocatoria;
use App\Models\Preseleccion\ConvocatoriaCupo;
use App\Models\Preseleccion\SolicitudPreseleccion;

describe('autorización de convocatorias', function () {
    test('rechaza con 403 a usuarios sin permisos de preselección', function () {
        $sinPermisos = usuarioCon();
        $convocatoria = Convocatoria::factory()->create();

        comoUsuario($sinPermisos)->getJson('/api/v1/preseleccion/convocatorias')->assertForbidden();
        comoUsuario($sinPermisos)->getJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}")->assertForbidden();
        comoUsuario($sinPermisos)->postJson('/api/v1/preseleccion/convocatorias', [])->assertForbidden();
        comoUsuario($sinPermisos)->putJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}", [])->assertForbidden();
        comoUsuario($sinPermisos)->postJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}/abrir")->assertForbidden();
        comoUsuario($sinPermisos)->postJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}/cerrar")->assertForbidden();
        comoUsuario($sinPermisos)->deleteJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}")->assertForbidden();
    });

    test('permite leer convocatorias con preseleccion.solicitud.show pero bloquea mutaciones', function () {
        $lector = usuarioCon(Permission::PreseleccionSolicitudShow);
        $convocatoria = Convocatoria::factory()->create();

        comoUsuario($lector)->getJson('/api/v1/preseleccion/convocatorias')->assertOk();
        comoUsuario($lector)->getJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}")->assertOk();
        comoUsuario($lector)->postJson('/api/v1/preseleccion/convocatorias', [])->assertForbidden();
        comoUsuario($lector)->putJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}", [])->assertForbidden();
        comoUsuario($lector)->postJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}/abrir")->assertForbidden();
        comoUsuario($lector)->postJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}/cerrar")->assertForbidden();
        comoUsuario($lector)->deleteJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}")->assertForbidden();
    });
});

describe('CRUD y ciclo de vida de convocatorias', function () {
    test('crea, consulta, actualiza y elimina una convocatoria con sus cupos', function () {
        $admin = usuarioCon(Permission::PreseleccionConvocatoriaShow, Permission::PreseleccionConvocatoriaUpdate);
        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $plan = PlanEstudio::factory()->primaria()->create();
        $grado1 = Grado::factory()->for($plan, 'planEstudio')->create(['orden' => 1, 'nombre' => '1.er Grado', 'nombre_corto' => '1G']);
        $grado2 = Grado::factory()->for($plan, 'planEstudio')->create(['orden' => 2, 'nombre' => '2.º Grado', 'nombre_corto' => '2G']);

        $resCrear = comoUsuario($admin)->postJson('/api/v1/preseleccion/convocatorias', [
            'periodo_escolar_id' => $periodo->id,
            'titulo' => 'Preselección 2026-2027',
            'descripcion' => '## Bienvenidos',
            'instrucciones' => '- Partida de nacimiento',
            'fecha_inicio' => now()->toDateString(),
            'fecha_fin' => now()->addDays(15)->toDateString(),
            'cupos' => [
                ['grado_id' => $grado1->id, 'cupos' => 30, 'activo' => true],
                ['grado_id' => $grado2->id, 'cupos' => null, 'activo' => false],
            ],
        ])->assertCreated();

        $id = $resCrear->json('data.id');
        expect($resCrear->json('data.estado'))->toBe(EstadoConvocatoria::Borrador->value)
            ->and($resCrear->json('data.grados_activos_count'))->toBe(1)
            ->and($resCrear->json('data.cupos'))->toHaveCount(2)
            ->and($resCrear->json('data.resumen_estados.pendiente'))->toBe(0);

        comoUsuario($admin)->getJson('/api/v1/preseleccion/convocatorias?search=2026-2027')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $id);

        comoUsuario($admin)->putJson("/api/v1/preseleccion/convocatorias/{$id}", [
            'periodo_escolar_id' => $periodo->id,
            'titulo' => 'Preselección Actualizada',
            'descripcion' => 'Texto actualizado',
            'instrucciones' => null,
            'fecha_inicio' => null,
            'fecha_fin' => null,
            'cupos' => [
                ['grado_id' => $grado1->id, 'cupos' => 25, 'activo' => true],
            ],
        ])->assertOk()
            ->assertJsonPath('data.titulo', 'Preselección Actualizada')
            ->assertJsonCount(1, 'data.cupos');

        expect(ConvocatoriaCupo::query()->where('convocatoria_id', $id)->count())->toBe(1);

        comoUsuario($admin)->deleteJson("/api/v1/preseleccion/convocatorias/{$id}")
            ->assertOk();

        expect(Convocatoria::query()->find($id))->toBeNull();
    });

    test('rechaza crear o abrir una convocatoria asociada a un periodo escolar cerrado', function () {
        $admin = usuarioCon(Permission::PreseleccionConvocatoriaUpdate);
        $periodoCerrado = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Cerrado]);
        $grado = Grado::factory()->create();

        comoUsuario($admin)->postJson('/api/v1/preseleccion/convocatorias', [
            'periodo_escolar_id' => $periodoCerrado->id,
            'titulo' => 'Convocatoria inválida',
            'cupos' => [['grado_id' => $grado->id, 'cupos' => 20, 'activo' => true]],
        ])->assertStatus(422);

        $convocatoria = Convocatoria::factory()->create([
            'periodo_escolar_id' => $periodoCerrado->id,
            'estado' => EstadoConvocatoria::Borrador,
        ]);
        ConvocatoriaCupo::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'activo' => true,
        ]);

        comoUsuario($admin)->postJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}/abrir")
            ->assertStatus(422);
    });

    test('exige al menos un grado activo para abrir o mantener abierta y solo permite una convocatoria abierta', function () {
        $admin = usuarioCon(Permission::PreseleccionConvocatoriaUpdate);
        $periodo = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $grado = Grado::factory()->create();

        $primera = Convocatoria::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'estado' => EstadoConvocatoria::Borrador,
        ]);

        // Sin grados activos no se puede abrir
        comoUsuario($admin)->postJson("/api/v1/preseleccion/convocatorias/{$primera->id}/abrir")
            ->assertStatus(422);

        ConvocatoriaCupo::factory()->create([
            'convocatoria_id' => $primera->id,
            'grado_id' => $grado->id,
            'activo' => true,
        ]);

        comoUsuario($admin)->postJson("/api/v1/preseleccion/convocatorias/{$primera->id}/abrir")
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoConvocatoria::Abierta->value);

        // No se puede dejar abierta sin grados activos
        comoUsuario($admin)->putJson("/api/v1/preseleccion/convocatorias/{$primera->id}", [
            'periodo_escolar_id' => $periodo->id,
            'titulo' => $primera->titulo,
            'cupos' => [['grado_id' => $grado->id, 'cupos' => 10, 'activo' => false]],
        ])->assertStatus(422);

        // No se puede abrir una segunda convocatoria mientras la primera esté abierta
        $segunda = Convocatoria::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'estado' => EstadoConvocatoria::Borrador,
        ]);
        ConvocatoriaCupo::factory()->create([
            'convocatoria_id' => $segunda->id,
            'grado_id' => $grado->id,
            'activo' => true,
        ]);

        comoUsuario($admin)->postJson("/api/v1/preseleccion/convocatorias/{$segunda->id}/abrir")
            ->assertStatus(422);

        // No se puede eliminar una convocatoria abierta
        comoUsuario($admin)->deleteJson("/api/v1/preseleccion/convocatorias/{$primera->id}")
            ->assertStatus(422);

        // Cerrar primera permite abrir segunda
        comoUsuario($admin)->postJson("/api/v1/preseleccion/convocatorias/{$primera->id}/cerrar")
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoConvocatoria::Cerrada->value);

        comoUsuario($admin)->postJson("/api/v1/preseleccion/convocatorias/{$segunda->id}/abrir")
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoConvocatoria::Abierta->value);
    });

    test('impide eliminar una convocatoria o cambiar su periodo si ya tiene solicitudes', function () {
        $admin = usuarioCon(Permission::PreseleccionConvocatoriaUpdate);
        $periodo1 = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Activo]);
        $periodo2 = PeriodoEscolar::factory()->create(['estado' => EstadoPeriodo::Borrador]);
        $grado = Grado::factory()->create();

        $convocatoria = Convocatoria::factory()->cerrada()->create([
            'periodo_escolar_id' => $periodo1->id,
        ]);
        SolicitudPreseleccion::factory()->create([
            'convocatoria_id' => $convocatoria->id,
            'grado_id' => $grado->id,
            'estado' => EstadoSolicitud::Pendiente,
        ]);

        comoUsuario($admin)->putJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}", [
            'periodo_escolar_id' => $periodo2->id,
            'titulo' => $convocatoria->titulo,
            'cupos' => [['grado_id' => $grado->id, 'cupos' => 10, 'activo' => true]],
        ])->assertStatus(422);

        comoUsuario($admin)->deleteJson("/api/v1/preseleccion/convocatorias/{$convocatoria->id}")
            ->assertStatus(422);
    });

    test('devuelve 404 para convocatorias inexistentes', function () {
        $admin = usuarioCon(Permission::PreseleccionConvocatoriaShow, Permission::PreseleccionConvocatoriaUpdate);

        comoUsuario($admin)->getJson('/api/v1/preseleccion/convocatorias/99999')->assertNotFound();
        comoUsuario($admin)->postJson('/api/v1/preseleccion/convocatorias/99999/abrir')->assertNotFound();
        comoUsuario($admin)->postJson('/api/v1/preseleccion/convocatorias/99999/cerrar')->assertNotFound();
        comoUsuario($admin)->deleteJson('/api/v1/preseleccion/convocatorias/99999')->assertNotFound();
    });
});
