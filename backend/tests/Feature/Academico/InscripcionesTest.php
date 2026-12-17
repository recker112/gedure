<?php

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoMateriaPendiente;
use App\Enums\Role;
use App\Enums\Usuarios\EstadoImportacion;
use App\Enums\Usuarios\TipoImportacion;
use App\Models\Academico\Asignacion;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Materia;
use App\Models\Academico\MateriaPendiente;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Usuarios\Estudiante;
use Illuminate\Support\Facades\Storage;

/**
 * Inscripciones, orden de lista, materias pendientes e integración con
 * estudiantes e importación masiva (docs/fases/fase-2-academico.md §2.9–2.10 y §4.3–4.4).
 */
describe('permisos y SeccionPolicy en inscripciones', function () {
    test('sin el permiso correspondiente responden 403', function (string $metodo, string $ruta, array $body = []) {
        $periodo = PeriodoEscolar::factory()->activo()->create();
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $seccion = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id]);
        $inscripcion = Inscripcion::factory()->enSeccion($seccion)->create();
        $materia = Materia::factory()->create();
        $pendiente = MateriaPendiente::factory()->create([
            'inscripcion_id' => $inscripcion->id,
            'estudiante_id' => $inscripcion->estudiante_id,
            'materia_id' => $materia->id,
            'grado_origen_id' => $grado->id,
        ]);

        $url = str_replace(
            ['{seccion}', '{inscripcion}', '{pendiente}'],
            [(string) $seccion->id, (string) $inscripcion->id, (string) $pendiente->id],
            $ruta,
        );

        comoUsuario(usuarioCon(Role::Representante))
            ->json($metodo, $url, $body)
            ->assertForbidden()
            ->assertExactJson(['status' => 403, 'msg' => 'No tienes permiso para realizar esta acción']);
    })->with([
        'GET inscripciones' => ['GET', '/api/v1/academico/secciones/{seccion}/inscripciones'],
        'POST inscripciones' => ['POST', '/api/v1/academico/secciones/{seccion}/inscripciones', ['estudiante_ids' => [1]]],
        'POST ordenar lista' => ['POST', '/api/v1/academico/secciones/{seccion}/inscripciones/ordenar-lista'],
        'PATCH inscripcion' => ['PATCH', '/api/v1/academico/inscripciones/{inscripcion}', ['observaciones' => 'Nota']],
        'DELETE inscripcion' => ['DELETE', '/api/v1/academico/inscripciones/{inscripcion}'],
        'POST pendiente' => ['POST', '/api/v1/academico/inscripciones/{inscripcion}/materias-pendientes', ['materia_id' => 1, 'grado_origen_id' => 1]],
        'PATCH pendiente' => ['PATCH', '/api/v1/academico/materias-pendientes/{pendiente}', ['estado' => 'aprobada']],
        'DELETE pendiente' => ['DELETE', '/api/v1/academico/materias-pendientes/{pendiente}'],
    ]);

    test('profesor solo puede listar inscripciones de sus secciones asignadas o guiadas', function () {
        $profesor = usuarioCon(Role::Profesor);
        $periodo = PeriodoEscolar::factory()->activo()->create();
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $materia = Materia::factory()->create();

        $propia = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id, 'letra' => 'A']);
        Asignacion::factory()->create(['seccion_id' => $propia->id, 'materia_id' => $materia->id, 'profesor_id' => $profesor->id]);
        Inscripcion::factory()->enSeccion($propia)->create();

        $ajena = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id, 'letra' => 'B']);

        comoUsuario($profesor)
            ->getJson(route('academico.secciones.inscripciones.index', $propia->id))
            ->assertOk()
            ->assertJsonCount(1, 'data');

        comoUsuario($profesor)
            ->getJson(route('academico.secciones.inscripciones.index', $ajena->id))
            ->assertForbidden()
            ->assertJsonPath('msg', __('academico.seccion_sin_acceso'));
    });
});

describe('inscripciones en bloque, orden de lista, cambio de sección, retiro y borrado', function () {
    test('inscribe en bloque con fallos parciales, ordena alfabéticamente y bloquea borrar estudiante con historial', function () {
        $admin = usuarioCon(Role::Admin);
        $periodo = PeriodoEscolar::factory()->activo()->create(['nombre' => '2026-2027']);
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create(['nombre' => 'Telemática']);
        $grado = $plan->grados()->firstOrFail();
        $secA = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id, 'letra' => 'A', 'codigo' => '1A-TEL']);
        $secB = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id, 'letra' => 'B', 'codigo' => '1B-TEL']);

        $eZamora = Estudiante::factory()->create(['apellidos' => 'Zamora', 'nombres' => 'Luis']);
        $eAlvarez = Estudiante::factory()->create(['apellidos' => 'Alvarez', 'nombres' => 'Ana']);
        $eRetirado = Estudiante::factory()->retirado()->create();
        $eYaInscrito = Estudiante::factory()->create();
        Inscripcion::factory()->enSeccion($secB)->create(['estudiante_id' => $eYaInscrito->id]);

        $res = comoUsuario($admin)
            ->postJson(route('academico.secciones.inscripciones.store', $secA->id), [
                'estudiante_ids' => [$eZamora->id, $eAlvarez->id, $eRetirado->id, $eYaInscrito->id],
            ])
            ->assertOk()
            ->assertJsonCount(2, 'data.created')
            ->assertJsonCount(2, 'data.failed');

        expect(array_column($res->json('data.failed'), 'estudiante_id'))->toBe([$eRetirado->id, $eYaInscrito->id]);

        // Ordenar lista alfabéticamente: Alvarez = 1, Zamora = 2
        $ordenada = comoUsuario($admin)
            ->postJson(route('academico.secciones.inscripciones.ordenar', $secA->id))
            ->assertOk()
            ->json('data');

        expect(array_column($ordenada, 'estudiante_id'))->toBe([$eAlvarez->id, $eZamora->id])
            ->and(array_column($ordenada, 'numero_lista'))->toBe([1, 2]);

        // EstudianteResource expone inscripcion_actual y DELETE /estudiantes/{id} responde 422
        comoUsuario($admin)
            ->getJson(route('usuarios.estudiantes.show', $eAlvarez->id))
            ->assertOk()
            ->assertJsonPath('data.inscripcion_actual.seccion_id', $secA->id)
            ->assertJsonPath('data.inscripcion_actual.numero_lista', 1);

        comoUsuario($admin)
            ->deleteJson(route('usuarios.estudiantes.destroy', $eAlvarez->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.estudiante_con_historial_no_eliminable'));

        // DELETE /secciones/{id} responde 422 si tiene inscripciones
        comoUsuario($admin)
            ->deleteJson(route('academico.secciones.destroy', $secA->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.seccion_en_uso_no_eliminable'));

        // GET /periodos/{id} refleja inscripciones_count
        comoUsuario($admin)
            ->getJson(route('academico.periodos.show', $periodo->id))
            ->assertOk()
            ->assertJsonPath('data.inscripciones_count', 3);
    });

    test('permite cambiar de sección en el mismo periodo, retirar y borrar inscripción sin dependencias', function () {
        $admin = usuarioCon(Role::Admin);
        $p1 = PeriodoEscolar::factory()->activo()->create();
        $p2 = PeriodoEscolar::factory()->create();
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();

        $secA = Seccion::factory()->create(['periodo_escolar_id' => $p1->id, 'grado_id' => $grado->id, 'letra' => 'A']);
        $secB = Seccion::factory()->create(['periodo_escolar_id' => $p1->id, 'grado_id' => $grado->id, 'letra' => 'B']);
        $secOtroPeriodo = Seccion::factory()->create(['periodo_escolar_id' => $p2->id, 'grado_id' => $grado->id, 'letra' => 'A']);

        $inscripcion = Inscripcion::factory()->enSeccion($secA)->create();

        // Cambio a otro periodo → 422
        comoUsuario($admin)
            ->patchJson(route('academico.inscripciones.update', $inscripcion->id), [
                'seccion_id' => $secOtroPeriodo->id,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.inscripcion_cambio_otro_periodo'));

        // Cambio dentro del mismo periodo + retiro registra retirado_at
        $res = comoUsuario($admin)
            ->patchJson(route('academico.inscripciones.update', $inscripcion->id), [
                'seccion_id' => $secB->id,
                'estado' => EstadoInscripcion::Retirada->value,
                'observaciones' => 'Cambio de domicilio',
            ])
            ->assertOk()
            ->assertJsonPath('data.seccion_id', $secB->id)
            ->assertJsonPath('data.estado', EstadoInscripcion::Retirada->value);

        expect($res->json('data.retirado_at'))->not->toBeNull();

        // Por defecto GET /inscripciones solo trae activas; estado=todos incluye retiradas
        comoUsuario($admin)->getJson(route('academico.secciones.inscripciones.index', $secB->id))->assertOk()->assertJsonCount(0, 'data');
        comoUsuario($admin)->getJson(route('academico.secciones.inscripciones.index', [$secB->id, 'estado' => 'todos']))->assertOk()->assertJsonCount(1, 'data');

        // Borrar inscripción sin materias pendientes
        comoUsuario($admin)
            ->deleteJson(route('academico.inscripciones.destroy', $inscripcion->id))
            ->assertOk();

        expect(Inscripcion::find($inscripcion->id))->toBeNull();
    });
});

describe('materias pendientes (decisión 2)', function () {
    test('rechaza Primaria (422), advierte al superar 2 en Media Técnica, permite resolver y borrar', function () {
        $admin = usuarioCon(Role::Admin);
        $periodo = PeriodoEscolar::factory()->activo()->create();
        $primaria = PlanEstudio::factory()->primaria()->conGradosPlantilla()->create();
        $tecnica = PlanEstudio::factory()->conGradosPlantilla()->create();
        $gradoPrimaria = $primaria->grados()->firstOrFail();
        $gradoTecnica1 = $tecnica->grados()->where('orden', 1)->firstOrFail();
        $gradoTecnica2 = $tecnica->grados()->where('orden', 2)->firstOrFail();

        $seccion = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $gradoTecnica2->id]);
        $inscripcion = Inscripcion::factory()->enSeccion($seccion)->create();

        $m1 = Materia::factory()->create();
        $m2 = Materia::factory()->create();
        $m3 = Materia::factory()->create();

        // Primaria → 422
        comoUsuario($admin)
            ->postJson(route('academico.inscripciones.pendientes.store', $inscripcion->id), [
                'materia_id' => $m1->id,
                'grado_origen_id' => $gradoPrimaria->id,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.materia_pendiente_solo_media_tecnica'));

        // 1.ª y 2.ª en Media Técnica → 201 sin advertencias
        $p1 = comoUsuario($admin)
            ->postJson(route('academico.inscripciones.pendientes.store', $inscripcion->id), [
                'materia_id' => $m1->id,
                'grado_origen_id' => $gradoTecnica1->id,
            ])
            ->assertCreated()
            ->assertJsonPath('advertencias', [])
            ->json('data.id');

        // Duplicada → 422
        comoUsuario($admin)
            ->postJson(route('academico.inscripciones.pendientes.store', $inscripcion->id), [
                'materia_id' => $m1->id,
                'grado_origen_id' => $gradoTecnica1->id,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.materia_pendiente_duplicada'));

        comoUsuario($admin)
            ->postJson(route('academico.inscripciones.pendientes.store', $inscripcion->id), [
                'materia_id' => $m2->id,
                'grado_origen_id' => $gradoTecnica1->id,
            ])
            ->assertCreated()
            ->assertJsonPath('advertencias', []);

        // 3.ª supera el tope orientativo de 2 → 201 CON advertencia (no bloqueo duro)
        $res3 = comoUsuario($admin)
            ->postJson(route('academico.inscripciones.pendientes.store', $inscripcion->id), [
                'materia_id' => $m3->id,
                'grado_origen_id' => $gradoTecnica1->id,
            ])
            ->assertCreated();

        expect($res3->json('advertencias'))->toHaveCount(1);

        // No se puede eliminar la inscripción ni el grado/materia mientras tenga pendientes
        comoUsuario($admin)
            ->deleteJson(route('academico.inscripciones.destroy', $inscripcion->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.inscripcion_con_dependencias_no_eliminable'));

        comoUsuario($admin)
            ->deleteJson(route('academico.materias.destroy', $m1->id))
            ->assertUnprocessable();

        // Resolver pendiente marca resuelta_at
        $resuelta = comoUsuario($admin)
            ->patchJson(route('academico.pendientes.update', $p1), [
                'estado' => EstadoMateriaPendiente::Aprobada->value,
                'observaciones' => 'Aprobada en revisión de octubre',
            ])
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoMateriaPendiente::Aprobada->value);

        expect($resuelta->json('data.resuelta_at'))->not->toBeNull();

        // Eliminar pendiente
        comoUsuario($admin)
            ->deleteJson(route('academico.pendientes.destroy', $p1))
            ->assertOk();

        expect(MateriaPendiente::find($p1))->toBeNull();
    });
});

describe('importación masiva con columna seccion (decisión 3)', function () {
    test('valida sección inexistente/ambigua e inscribe idempotentemente respetando actualizar_existentes', function () {
        Storage::fake('local');
        config()->set('queue.default', 'sync');

        $admin = usuarioCon(Role::Admin);
        $periodo = PeriodoEscolar::factory()->activo()->create();
        $plan1 = PlanEstudio::factory()->conGradosPlantilla()->create(['nombre' => 'Telemática']);
        $plan2 = PlanEstudio::factory()->conGradosPlantilla()->create(['nombre' => 'Contabilidad']);

        $secTel = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $plan1->grados()->where('orden', 1)->firstOrFail()->id,
            'letra' => 'A',
            'codigo' => '1A-TEL',
        ]);
        $secCont = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $plan2->grados()->where('orden', 1)->firstOrFail()->id,
            'letra' => 'A',
            'codigo' => '1A-CONT',
        ]);

        // Fila 1 válida (código único), fila 2 ambigua ("1.er Año A" existe en ambas menciones), fila 3 inexistente
        $archivo = archivoImportacion([
            [
                'estudiante_cedula' => '11900001',
                'estudiante_nombres' => 'Diego',
                'estudiante_apellidos' => 'Mendoza',
                'estudiante_fecha_nacimiento' => '12/04/2012',
                'estudiante_sexo' => 'M',
                'representante_cedula' => '15900001',
                'representante_nombre' => 'Pedro Mendoza',
                'representante_correo' => 'pedro.mendoza@ejemplo.com',
                'parentesco' => 'padre',
                'seccion' => '1A-TEL',
            ],
            [
                'estudiante_cedula' => '11900002',
                'estudiante_nombres' => 'Laura',
                'estudiante_apellidos' => 'Vargas',
                'estudiante_fecha_nacimiento' => '12/04/2012',
                'estudiante_sexo' => 'F',
                'representante_cedula' => '15900002',
                'representante_nombre' => 'Ana Vargas',
                'representante_correo' => 'ana.vargas@ejemplo.com',
                'parentesco' => 'madre',
                'seccion' => '1.er Año A',
            ],
            [
                'estudiante_cedula' => '11900003',
                'estudiante_nombres' => 'José',
                'estudiante_apellidos' => 'Ruiz',
                'estudiante_fecha_nacimiento' => '12/04/2012',
                'estudiante_sexo' => 'M',
                'representante_cedula' => '15900003',
                'representante_nombre' => 'Luis Ruiz',
                'representante_correo' => 'luis.ruiz@ejemplo.com',
                'parentesco' => 'padre',
                'seccion' => 'NO-EXISTE',
            ],
        ]);

        $id = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::RepresentantesEstudiantes->value,
                'archivo' => $archivo,
            ])
            ->assertStatus(202)
            ->json('data.id');

        comoUsuario($admin)
            ->getJson("/api/v1/importaciones/{$id}")
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoImportacion::Validada->value)
            ->assertJsonPath('data.resumen.validas', 1)
            ->assertJsonPath('data.resumen.con_error', 2);

        comoUsuario($admin)->postJson("/api/v1/importaciones/{$id}/confirmar")->assertStatus(202);

        $diego = Estudiante::where('cedula', '11900001')->firstOrFail();
        expect($diego->inscripcionActual?->seccion_id)->toBe($secTel->id);

        // Reimportar mismo estudiante en otra sección con actualizar_existentes = true cambia su sección sin duplicar
        $archivo2 = archivoImportacion([
            [
                'estudiante_cedula' => '11900001',
                'estudiante_nombres' => 'Diego',
                'estudiante_apellidos' => 'Mendoza',
                'estudiante_fecha_nacimiento' => '12/04/2012',
                'estudiante_sexo' => 'M',
                'representante_cedula' => '15900001',
                'representante_nombre' => 'Pedro Mendoza',
                'representante_correo' => 'pedro.mendoza@ejemplo.com',
                'parentesco' => 'padre',
                'seccion' => '1A-CONT',
            ],
        ]);

        $id2 = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::RepresentantesEstudiantes->value,
                'archivo' => $archivo2,
            ])
            ->assertStatus(202)
            ->json('data.id');

        comoUsuario($admin)
            ->postJson("/api/v1/importaciones/{$id2}/confirmar", ['actualizar_existentes' => true])
            ->assertStatus(202);

        expect($diego->fresh()->inscripcionActual?->seccion_id)->toBe($secCont->id)
            ->and($diego->inscripciones()->count())->toBe(1);
    });
});
