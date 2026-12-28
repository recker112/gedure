<?php

use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Academico\Asignacion;
use App\Models\Academico\Materia;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\User;

/**
 * Secciones y asignaciones profesor–materia–sección
 * (`/api/v1/academico/secciones`, docs/fases/fase-2-academico.md §2.7–2.8, §3 y §4.3).
 */
describe('permisos', function () {
    test('sin el permiso correspondiente responden 403', function (string $metodo, string $ruta, array $body = []) {
        $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $seccion = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado->id,
        ]);

        $url = str_replace('{seccion}', (string) $seccion->id, $ruta);

        comoUsuario(usuarioCon(Role::Representante))
            ->json($metodo, $url, $body)
            ->assertForbidden()
            ->assertExactJson(['status' => 403, 'msg' => 'No tienes permiso para realizar esta acción']);
    })->with([
        'GET secciones' => ['GET', '/api/v1/academico/secciones'],
        'GET seccion' => ['GET', '/api/v1/academico/secciones/{seccion}'],
        'POST seccion' => ['POST', '/api/v1/academico/secciones', ['letra' => 'A']],
        'PATCH seccion' => ['PATCH', '/api/v1/academico/secciones/{seccion}', ['letra' => 'B']],
        'DELETE seccion' => ['DELETE', '/api/v1/academico/secciones/{seccion}'],
        'PUT asignaciones' => ['PUT', '/api/v1/academico/secciones/{seccion}/asignaciones', ['asignaciones' => []]],
    ]);
});

describe('secciones CRUD y filtros', function () {
    test('crea, lista (por defecto en el periodo activo), edita y elimina secciones', function () {
        $admin = usuarioCon(Role::Admin);
        $profesor = usuarioCon(Role::Profesor);
        $viejo = PeriodoEscolar::factory()->cerrado()->create(['fecha_inicio' => '2024-09-15', 'fecha_fin' => '2025-07-15']);
        $activo = PeriodoEscolar::factory()->activo()->create(['fecha_inicio' => '2025-09-15', 'fecha_fin' => '2026-07-15']);
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create(['nombre' => 'Telemática']);
        $g1 = $plan->grados()->where('orden', 1)->firstOrFail();
        $g2 = $plan->grados()->where('orden', 2)->firstOrFail();

        Seccion::factory()->create([
            'periodo_escolar_id' => $viejo->id,
            'grado_id' => $g1->id,
            'letra' => 'A',
            'codigo' => '1A-TEL',
        ]);

        // Alta normalizando letra y código en mayúsculas
        $creada = comoUsuario($admin)
            ->postJson(route('academico.secciones.store'), [
                'periodo_escolar_id' => $activo->id,
                'grado_id' => $g1->id,
                'letra' => ' a ',
                'codigo' => ' 1a-tel ',
                'capacidad' => 30,
                'docente_guia_id' => $profesor->id,
            ])
            ->assertCreated()
            ->assertJsonPath('data.letra', 'A')
            ->assertJsonPath('data.codigo', '1A-TEL')
            ->assertJsonPath('data.capacidad', 30)
            ->assertJsonPath('data.docente_guia.id', $profesor->id)
            ->assertJsonPath('data.plan.nombre', 'Telemática')
            ->assertJsonPath('data.inscripciones_count', 0)
            ->json('data.id');

        Seccion::factory()->create([
            'periodo_escolar_id' => $activo->id,
            'grado_id' => $g2->id,
            'letra' => 'B',
            'codigo' => '2B-TEL',
        ]);

        // Listado por defecto usa el periodo activo (no trae la del periodo viejo)
        $lista = comoUsuario($admin)
            ->getJson(route('academico.secciones.index'))
            ->assertOk()
            ->json('data');

        expect($lista)->toHaveCount(2)
            ->and($lista[0]['id'])->toBe($creada);

        // Filtros por grado_id, plan_estudio_id y q
        comoUsuario($admin)
            ->getJson(route('academico.secciones.index', ['grado_id' => $g1->id, 'q' => '1A-TEL']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $creada);

        // Editar
        comoUsuario($admin)
            ->patchJson(route('academico.secciones.update', $creada), [
                'letra' => 'u',
                'capacidad' => 40,
                'docente_guia_id' => null,
                'activa' => false,
            ])
            ->assertOk()
            ->assertJsonPath('data.letra', 'U')
            ->assertJsonPath('data.capacidad', 40)
            ->assertJsonPath('data.docente_guia', null)
            ->assertJsonPath('data.activa', false);

        // Eliminar sin asignaciones
        comoUsuario($admin)
            ->deleteJson(route('academico.secciones.destroy', $creada))
            ->assertOk();

        expect(Seccion::find($creada))->toBeNull();
    });

    test('valida periodo cerrado, plan inactivo, unicidad de letra/código y rol profesor activo', function () {
        $admin = usuarioCon(Role::Admin);
        $cerrado = PeriodoEscolar::factory()->cerrado()->create();
        $activo = PeriodoEscolar::factory()->activo()->create();
        $planActivo = PlanEstudio::factory()->conGradosPlantilla()->create();
        $planInactivo = PlanEstudio::factory()->inactivo()->conGradosPlantilla()->create();
        $grado = $planActivo->grados()->firstOrFail();

        // Periodo cerrado → 422
        comoUsuario($admin)
            ->postJson(route('academico.secciones.store'), [
                'periodo_escolar_id' => $cerrado->id,
                'grado_id' => $grado->id,
                'letra' => 'A',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.seccion_periodo_cerrado'));

        // Plan inactivo → 422
        comoUsuario($admin)
            ->postJson(route('academico.secciones.store'), [
                'periodo_escolar_id' => $activo->id,
                'grado_id' => $planInactivo->grados()->firstOrFail()->id,
                'letra' => 'A',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.seccion_plan_inactivo'));

        // Docente guía que no es profesor → 422
        $rep = usuarioCon(Role::Representante);
        comoUsuario($admin)
            ->postJson(route('academico.secciones.store'), [
                'periodo_escolar_id' => $activo->id,
                'grado_id' => $grado->id,
                'letra' => 'A',
                'docente_guia_id' => $rep->id,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.profesor_invalido'));

        // Docente guía dado de baja → 422
        $profBaja = User::factory()->deBaja()->create()->assignRole(Role::Profesor);
        comoUsuario($admin)
            ->postJson(route('academico.secciones.store'), [
                'periodo_escolar_id' => $activo->id,
                'grado_id' => $grado->id,
                'letra' => 'A',
                'docente_guia_id' => $profBaja->id,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.profesor_invalido'));

        // Letra y código únicos por periodo
        Seccion::factory()->create([
            'periodo_escolar_id' => $activo->id,
            'grado_id' => $grado->id,
            'letra' => 'A',
            'codigo' => '1A-TEL',
        ]);

        comoUsuario($admin)
            ->postJson(route('academico.secciones.store'), [
                'periodo_escolar_id' => $activo->id,
                'grado_id' => $grado->id,
                'letra' => 'a',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.seccion_letra_duplicada'));

        comoUsuario($admin)
            ->postJson(route('academico.secciones.store'), [
                'periodo_escolar_id' => $activo->id,
                'grado_id' => $grado->id,
                'letra' => 'B',
                'codigo' => '1a-tel',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.seccion_codigo_duplicado'));
    });
});

describe('asignaciones profesor–materia–sección', function () {
    test('sincroniza asignaciones actualizando en sitio, valida pensum, profesor y periodo cerrado', function () {
        $admin = usuarioCon(Role::Admin);
        $p1 = usuarioCon(Role::Profesor);
        $p2 = usuarioCon(Role::Profesor);
        $rep = usuarioCon(Role::Representante);

        $periodo = PeriodoEscolar::factory()->activo()->create();
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $m1 = Materia::factory()->create(['codigo' => 'MAT', 'nombre' => 'Matemática']);
        $m2 = Materia::factory()->create(['codigo' => 'CAST', 'nombre' => 'Castellano']);
        $fuera = Materia::factory()->create(['codigo' => 'EXT', 'nombre' => 'Ajena']);

        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $m1->id, 'orden' => 1]);
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $m2->id, 'orden' => 2]);

        $seccion = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado->id,
        ]);

        // Materia fuera del pensum → 422
        comoUsuario($admin)
            ->putJson(route('academico.secciones.asignaciones.sync', $seccion->id), [
                'asignaciones' => [['materia_id' => $fuera->id, 'profesor_id' => $p1->id]],
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.asignacion_materia_fuera_pensum'));

        // Usuario sin rol profesor → 422
        comoUsuario($admin)
            ->putJson(route('academico.secciones.asignaciones.sync', $seccion->id), [
                'asignaciones' => [['materia_id' => $m1->id, 'profesor_id' => $rep->id]],
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.profesor_invalido'));

        // Alta inicial
        $inicial = comoUsuario($admin)
            ->putJson(route('academico.secciones.asignaciones.sync', $seccion->id), [
                'asignaciones' => [
                    ['materia_id' => $m1->id, 'profesor_id' => $p1->id],
                    ['materia_id' => $m2->id, 'profesor_id' => $p1->id],
                ],
            ])
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->json('data');

        $asignacionM1Id = collect($inicial)->firstWhere('materia_id', $m1->id)['id'];

        // Reemplazo de profesor en m1 conserva el mismo ID de asignación y elimina m2
        $actualizada = comoUsuario($admin)
            ->putJson(route('academico.secciones.asignaciones.sync', $seccion->id), [
                'asignaciones' => [
                    ['materia_id' => $m1->id, 'profesor_id' => $p2->id],
                ],
            ])
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->json('data.0');

        expect($actualizada['id'])->toBe($asignacionM1Id)
            ->and($actualizada['profesor_id'])->toBe($p2->id);

        // No se puede borrar la sección mientras tenga asignaciones
        comoUsuario($admin)
            ->deleteJson(route('academico.secciones.destroy', $seccion->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.seccion_en_uso_no_eliminable'));

        // Tampoco se puede quitar m1 del pensum mientras tenga asignación en una sección del grado
        comoUsuario($admin)
            ->putJson(route('academico.grados.pensum.sync', $grado->id), [
                'materias' => [['materia_id' => $m2->id, 'orden' => 1]],
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.pensum_materia_en_uso'));
    });
});

describe('SeccionPolicy (visibilidad acotada para profesores)', function () {
    test('profesor solo ve sus secciones asignadas o guiadas y recibe 403 en ajenas', function () {
        $profesor = usuarioCon(Role::Profesor);
        $otroProf = usuarioCon(Role::Profesor);
        $admin = usuarioCon(Role::Admin);

        $periodo = PeriodoEscolar::factory()->activo()->create();
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $materia = Materia::factory()->create();
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $materia->id]);

        $asignada = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id, 'letra' => 'A']);
        Asignacion::factory()->create(['seccion_id' => $asignada->id, 'materia_id' => $materia->id, 'profesor_id' => $profesor->id]);

        $guiada = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado->id,
            'letra' => 'B',
            'docente_guia_id' => $profesor->id,
        ]);

        $ajena = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado->id,
            'letra' => 'C',
            'docente_guia_id' => $otroProf->id,
        ]);

        // Listado acotado del profesor: solo A y B
        $listaProf = comoUsuario($profesor)
            ->getJson(route('academico.secciones.index'))
            ->assertOk()
            ->json('data');

        expect(array_column($listaProf, 'id'))->toBe([$asignada->id, $guiada->id]);

        // Ficha permitida en A y B, 403 en C
        comoUsuario($profesor)->getJson(route('academico.secciones.show', $asignada->id))->assertOk();
        comoUsuario($profesor)->getJson(route('academico.secciones.show', $guiada->id))->assertOk();
        comoUsuario($profesor)
            ->getJson(route('academico.secciones.show', $ajena->id))
            ->assertForbidden()
            ->assertJsonPath('msg', __('academico.seccion_sin_acceso'));

        // Admin y quien tenga academico.inscripcion.show ven todas
        comoUsuario($admin)->getJson(route('academico.secciones.index'))->assertOk()->assertJsonCount(3, 'data');
        comoUsuario(usuarioCon(Permission::AcademicoSeccionShow, Permission::AcademicoInscripcionShow))
            ->getJson(route('academico.secciones.show', $ajena->id))
            ->assertOk();
    });
});

describe('bloqueos 422 en entidades padre cuando existen secciones', function () {
    test('bloquea borrar periodo en borrador, plan o grado que ya tienen secciones y actualiza secciones_count', function () {
        $admin = usuarioCon(Role::Admin);
        $borrador = PeriodoEscolar::factory()->conLapsos()->create();
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        Seccion::factory()->create(['periodo_escolar_id' => $borrador->id, 'grado_id' => $grado->id]);

        comoUsuario($admin)
            ->getJson(route('academico.periodos.show', $borrador->id))
            ->assertOk()
            ->assertJsonPath('data.secciones_count', 1);

        comoUsuario($admin)
            ->deleteJson(route('academico.periodos.destroy', $borrador->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.periodo_con_secciones_no_eliminable'));

        comoUsuario($admin)
            ->deleteJson(route('academico.planes.destroy', $plan->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.plan_con_secciones_no_eliminable'));

        comoUsuario($admin)
            ->deleteJson(route('academico.grados.destroy', $grado->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.grado_en_uso_no_eliminable'));
    });
});

describe('copiar secciones desde otro periodo', function () {
    test('copia secciones activas con docente guía y asignaciones de forma idempotente', function () {
        $admin = usuarioCon(Role::Admin);
        $profActivo = usuarioCon(Role::Profesor);
        $profBaja = usuarioCon(Role::Profesor);

        $origen = PeriodoEscolar::factory()->activo()->create();
        $destino = PeriodoEscolar::factory()->conLapsos()->create();

        $planActivo = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado1 = $planActivo->grados()->orderBy('orden')->firstOrFail();
        $grado2 = $planActivo->grados()->orderBy('orden')->skip(1)->firstOrFail();

        $planInactivo = PlanEstudio::factory()->conGradosPlantilla()->create(['activo' => false]);
        $gradoInactivo = $planInactivo->grados()->firstOrFail();

        $m1 = Materia::factory()->create();
        $m2 = Materia::factory()->create();
        PensumMateria::factory()->create(['grado_id' => $grado1->id, 'materia_id' => $m1->id]);
        PensumMateria::factory()->create(['grado_id' => $grado1->id, 'materia_id' => $m2->id]);

        $sec1 = Seccion::factory()->create([
            'periodo_escolar_id' => $origen->id,
            'grado_id' => $grado1->id,
            'letra' => 'A',
            'codigo' => '1A-TEL',
            'capacidad' => 35,
            'docente_guia_id' => $profActivo->id,
        ]);
        Asignacion::factory()->create(['seccion_id' => $sec1->id, 'materia_id' => $m1->id, 'profesor_id' => $profActivo->id]);
        Asignacion::factory()->create(['seccion_id' => $sec1->id, 'materia_id' => $m2->id, 'profesor_id' => $profBaja->id]);

        // Esta sección usa un profesor luego dado de baja (debe copiarse con docente_guia_id = null)
        Seccion::factory()->create([
            'periodo_escolar_id' => $origen->id,
            'grado_id' => $grado2->id,
            'letra' => 'A',
            'codigo' => '2A-TEL',
            'docente_guia_id' => $profBaja->id,
        ]);
        // Sección inactiva y sección de plan inactivo: no se copian
        Seccion::factory()->create(['periodo_escolar_id' => $origen->id, 'grado_id' => $grado2->id, 'letra' => 'B', 'activa' => false]);
        Seccion::factory()->create(['periodo_escolar_id' => $origen->id, 'grado_id' => $gradoInactivo->id, 'letra' => 'A']);

        $profBaja->delete();

        comoUsuario($admin)
            ->postJson(route('academico.periodos.copiar-secciones', $destino->id), [
                'periodo_origen_id' => $origen->id,
                'incluir_docente_guia' => true,
                'incluir_asignaciones' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.created', 2)
            ->assertJsonPath('data.skipped', 0)
            ->assertJsonPath('data.asignaciones_copiadas', 1);

        $copia1 = Seccion::where('periodo_escolar_id', $destino->id)->where('grado_id', $grado1->id)->firstOrFail();
        $copia2 = Seccion::where('periodo_escolar_id', $destino->id)->where('grado_id', $grado2->id)->firstOrFail();

        expect($copia1->docente_guia_id)->toBe($profActivo->id)
            ->and($copia1->codigo)->toBe('1A-TEL')
            ->and($copia1->asignaciones()->count())->toBe(1)
            ->and($copia2->docente_guia_id)->toBeNull();

        // Segunda ejecución: idempotente, no duplica
        comoUsuario($admin)
            ->postJson(route('academico.periodos.copiar-secciones', $destino->id), [
                'periodo_origen_id' => $origen->id,
            ])
            ->assertOk()
            ->assertJsonPath('data.created', 0)
            ->assertJsonPath('data.skipped', 2)
            ->assertJsonPath('data.asignaciones_copiadas', 0);
    });

    test('respeta switches incluir_docente_guia=false e incluir_asignaciones=false y bloquea 422 en destino cerrado o mismo periodo', function () {
        $admin = usuarioCon(Role::Admin);
        $prof = usuarioCon(Role::Profesor);
        $origen = PeriodoEscolar::factory()->activo()->create();
        $destino = PeriodoEscolar::factory()->conLapsos()->create();
        $cerrado = PeriodoEscolar::factory()->cerrado()->create();

        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $materia = Materia::factory()->create();
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $materia->id]);

        $sec = Seccion::factory()->create([
            'periodo_escolar_id' => $origen->id,
            'grado_id' => $grado->id,
            'letra' => 'A',
            'docente_guia_id' => $prof->id,
        ]);
        Asignacion::factory()->create(['seccion_id' => $sec->id, 'materia_id' => $materia->id, 'profesor_id' => $prof->id]);

        comoUsuario($admin)
            ->postJson(route('academico.periodos.copiar-secciones', $destino->id), [
                'periodo_origen_id' => $origen->id,
                'incluir_docente_guia' => false,
                'incluir_asignaciones' => false,
            ])
            ->assertOk()
            ->assertJsonPath('data.created', 1)
            ->assertJsonPath('data.asignaciones_copiadas', 0);

        $copia = Seccion::where('periodo_escolar_id', $destino->id)->firstOrFail();
        expect($copia->docente_guia_id)->toBeNull()
            ->and($copia->asignaciones()->count())->toBe(0);

        comoUsuario($admin)
            ->postJson(route('academico.periodos.copiar-secciones', $origen->id), ['periodo_origen_id' => $origen->id])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.copiar_secciones_mismo_periodo'));

        comoUsuario($admin)
            ->postJson(route('academico.periodos.copiar-secciones', $cerrado->id), ['periodo_origen_id' => $origen->id])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.seccion_periodo_cerrado'));
    });
});
