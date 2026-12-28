<?php

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\NivelEducativo;
use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Academico\Grado;
use App\Models\Academico\Materia;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PlanEstudio;

/**
 * Planes de estudio, grados, catálogo de materias y pensum
 * (`/api/v1/academico/planes-estudio`, `/grados` y `/materias`,
 * docs/fases/fase-2-academico.md §2.3–2.6 y §4.2).
 */
describe('permisos', function () {
    test('sin el permiso correspondiente responden 403', function (string $metodo, string $ruta, array $body = []) {
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $materia = Materia::factory()->create();

        $url = str_replace(
            ['{plan}', '{grado}', '{materia}'],
            [(string) $plan->id, (string) $grado->id, (string) $materia->id],
            $ruta,
        );

        comoUsuario(usuarioCon(Role::Profesor))
            ->json($metodo, $url, $body)
            ->assertForbidden()
            ->assertExactJson(['status' => 403, 'msg' => 'No tienes permiso para realizar esta acción']);
    })->with([
        'GET planes' => ['GET', '/api/v1/academico/planes-estudio'],
        'GET plan' => ['GET', '/api/v1/academico/planes-estudio/{plan}'],
        'POST plan' => ['POST', '/api/v1/academico/planes-estudio', ['nombre' => 'Telemática', 'codigo_ministerio' => '31059', 'nivel' => 'media_tecnica']],
        'PATCH plan' => ['PATCH', '/api/v1/academico/planes-estudio/{plan}', ['nombre' => 'Editado']],
        'DELETE plan' => ['DELETE', '/api/v1/academico/planes-estudio/{plan}'],
        'POST grado' => ['POST', '/api/v1/academico/planes-estudio/{plan}/grados', ['orden' => 7, 'nombre' => '7.º Año', 'nombre_corto' => '7A']],
        'POST plantilla grados' => ['POST', '/api/v1/academico/planes-estudio/{plan}/grados/plantilla'],
        'PATCH grado' => ['PATCH', '/api/v1/academico/grados/{grado}', ['nombre' => 'Editado']],
        'DELETE grado' => ['DELETE', '/api/v1/academico/grados/{grado}'],
        'PUT pensum' => ['PUT', '/api/v1/academico/grados/{grado}/pensum', ['materias' => []]],
        'GET materias' => ['GET', '/api/v1/academico/materias'],
        'POST materia' => ['POST', '/api/v1/academico/materias', ['codigo' => 'MAT', 'nombre' => 'Matemática', 'nombre_corto' => 'Mat.']],
        'PATCH materia' => ['PATCH', '/api/v1/academico/materias/{materia}', ['nombre' => 'Editada']],
        'DELETE materia' => ['DELETE', '/api/v1/academico/materias/{materia}'],
    ]);
});

describe('planes de estudio', function () {
    test('crea Primaria y menciones de Media Técnica derivando la escala y con plantilla opcional', function () {
        $usuario = usuarioCon(Permission::AcademicoPlanCreate);

        $primaria = comoUsuario($usuario)
            ->postJson(route('academico.planes.store'), [
                'nombre' => '  Educación Primaria  ',
                'codigo_ministerio' => ' ep-01 ',
                'nivel' => NivelEducativo::Primaria->value,
                'crear_grados_plantilla' => true,
            ])
            ->assertCreated()
            ->assertJsonPath('data.nombre', 'Educación Primaria')
            ->assertJsonPath('data.codigo_ministerio', 'EP-01')
            ->assertJsonPath('data.nivel', NivelEducativo::Primaria->value)
            ->assertJsonPath('data.escala', EscalaEvaluacion::Literal->value)
            ->assertJsonPath('data.activo', true)
            ->json('data');

        expect($primaria['grados'])->toHaveCount(6)
            ->and(array_column($primaria['grados'], 'nombre_corto'))->toBe(['1G', '2G', '3G', '4G', '5G', '6G'])
            ->and(array_column($primaria['grados'], 'es_egreso'))->toBe([false, false, false, false, false, false]);

        $telematica = comoUsuario($usuario)
            ->postJson(route('academico.planes.store'), [
                'nombre' => 'Telemática',
                'codigo_ministerio' => '31059',
                'nivel' => NivelEducativo::MediaTecnica->value,
                'crear_grados_plantilla' => true,
            ])
            ->assertCreated()
            ->assertJsonPath('data.escala', EscalaEvaluacion::Numerica->value)
            ->json('data');

        expect($telematica['grados'])->toHaveCount(6)
            ->and(array_column($telematica['grados'], 'nombre_corto'))->toBe(['1A', '2A', '3A', '4A', '5A', '6A'])
            ->and(array_column($telematica['grados'], 'es_egreso'))->toBe([false, false, false, false, false, true]);
    });

    test('rechaza nombre o código del ministerio duplicados', function () {
        PlanEstudio::factory()->create(['nombre' => 'Contabilidad', 'codigo_ministerio' => '31060']);
        $usuario = usuarioCon(Permission::AcademicoPlanCreate);

        comoUsuario($usuario)
            ->postJson(route('academico.planes.store'), [
                'nombre' => 'Contabilidad',
                'codigo_ministerio' => '31060',
                'nivel' => NivelEducativo::MediaTecnica->value,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nombre', 'codigo_ministerio']);
    });

    test('lista planes filtrables por nivel y activo, con grados y conteo de pensum', function () {
        $primaria = PlanEstudio::factory()->primaria()->conGradosPlantilla()->create(['nombre' => 'Educación Primaria']);
        $telematica = PlanEstudio::factory()->conGradosPlantilla()->create(['nombre' => 'Telemática']);
        $inactivo = PlanEstudio::factory()->inactivo()->create(['nombre' => 'Plan Antiguo']);

        $materia = Materia::factory()->create();
        PensumMateria::factory()->create([
            'grado_id' => $telematica->grados()->firstOrFail()->id,
            'materia_id' => $materia->id,
        ]);

        $usuario = usuarioCon(Permission::AcademicoPlanShow);

        $todos = comoUsuario($usuario)
            ->getJson(route('academico.planes.index'))
            ->assertOk()
            ->json('data');

        expect(array_column($todos, 'id'))->toBe([$primaria->id, $inactivo->id, $telematica->id])
            ->and($todos[2]['pensum_count'])->toBe(1)
            ->and($todos[2]['grados'][0]['pensum_count'])->toBe(1);

        $soloActivosTecnica = comoUsuario($usuario)
            ->getJson(route('academico.planes.index', ['activo' => 'true', 'nivel' => 'media_tecnica']))
            ->assertOk()
            ->json('data');

        expect(array_column($soloActivosTecnica, 'id'))->toBe([$telematica->id]);
    });

    test('muestra la ficha de un plan con grados y pensum completo, y 404 si no existe', function () {
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $materia = Materia::factory()->create(['codigo' => 'PROG1', 'nombre' => 'Programación I']);
        PensumMateria::factory()->create([
            'grado_id' => $grado->id,
            'materia_id' => $materia->id,
            'orden' => 1,
            'horas_semanales' => 6,
        ]);

        $usuario = usuarioCon(Permission::AcademicoPlanShow);

        comoUsuario($usuario)
            ->getJson(route('academico.planes.show', $plan->id))
            ->assertOk()
            ->assertJsonPath('data.grados.0.pensum.0.materia.codigo', 'PROG1')
            ->assertJsonPath('data.grados.0.pensum.0.horas_semanales', 6);

        comoUsuario($usuario)
            ->getJson(route('academico.planes.show', 999999))
            ->assertNotFound();
    });

    test('edita y elimina un plan sin secciones', function () {
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create([
            'nombre' => 'Administración',
            'codigo_ministerio' => 'ADM-1',
        ]);

        comoUsuario(usuarioCon(Permission::AcademicoPlanUpdate))
            ->patchJson(route('academico.planes.update', $plan->id), [
                'nombre' => 'Administración Mención Comercio',
                'codigo_ministerio' => 'adm-2',
                'activo' => false,
            ])
            ->assertOk()
            ->assertJsonPath('data.nombre', 'Administración Mención Comercio')
            ->assertJsonPath('data.codigo_ministerio', 'ADM-2')
            ->assertJsonPath('data.activo', false);

        comoUsuario(usuarioCon(Permission::AcademicoPlanDestroy))
            ->deleteJson(route('academico.planes.destroy', $plan->id))
            ->assertOk();

        expect(PlanEstudio::find($plan->id))->toBeNull()
            ->and(Grado::where('plan_estudio_id', $plan->id)->count())->toBe(0);
    });
});

describe('grados y plantilla rápida', function () {
    test('crea, edita y elimina grados validando orden único dentro del plan', function () {
        $plan = PlanEstudio::factory()->create();
        $admin = usuarioCon(Role::Admin);

        $g1 = comoUsuario($admin)
            ->postJson(route('academico.grados.store', $plan->id), [
                'orden' => 1,
                'nombre' => '1.er Año',
                'nombre_corto' => '1A',
            ])
            ->assertCreated()
            ->assertJsonPath('data.orden', 1)
            ->assertJsonPath('data.es_egreso', false)
            ->json('data.id');

        // Orden duplicado en el mismo plan → 422
        comoUsuario($admin)
            ->postJson(route('academico.grados.store', $plan->id), [
                'orden' => 1,
                'nombre' => 'Duplicado',
                'nombre_corto' => '1B',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['orden']);

        $g2 = comoUsuario($admin)
            ->postJson(route('academico.grados.store', $plan->id), [
                'orden' => 2,
                'nombre' => '2.º Año',
                'nombre_corto' => '2A',
            ])
            ->assertCreated()
            ->json('data.id');

        // Editar chocando con orden de otro grado → 422
        comoUsuario($admin)
            ->patchJson(route('academico.grados.update', $g2), ['orden' => 1])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['orden']);

        // Editar correctamente
        comoUsuario($admin)
            ->patchJson(route('academico.grados.update', $g2), [
                'nombre' => 'Segundo Año',
                'es_egreso' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.nombre', 'Segundo Año')
            ->assertJsonPath('data.es_egreso', true);

        // Eliminar grado
        comoUsuario($admin)
            ->deleteJson(route('academico.grados.destroy', $g1))
            ->assertOk();

        expect(Grado::find($g1))->toBeNull();
    });

    test('plantilla rápida genera los 6 grados solo si el plan está vacío', function () {
        $plan = PlanEstudio::factory()->create(['nivel' => NivelEducativo::MediaTecnica]);
        $usuario = usuarioCon(Permission::AcademicoPlanCreate);

        comoUsuario($usuario)
            ->postJson(route('academico.grados.plantilla', $plan->id))
            ->assertCreated()
            ->assertJsonCount(6, 'data')
            ->assertJsonPath('data.5.es_egreso', true);

        // Repetir cuando ya tiene grados → 422
        comoUsuario($usuario)
            ->postJson(route('academico.grados.plantilla', $plan->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.plan_ya_tiene_grados'));
    });
});

describe('catálogo de materias y pensum', function () {
    test('CRUD del catálogo de materias, normalización de código y filtros', function () {
        $admin = usuarioCon(Role::Admin);

        $id = comoUsuario($admin)
            ->postJson(route('academico.materias.store'), [
                'codigo' => ' pas ',
                'nombre' => 'Pasantía Profesional',
                'nombre_corto' => 'Pasantía',
                'area' => 'Técnica',
                'es_pasantia' => true,
            ])
            ->assertCreated()
            ->assertJsonPath('data.codigo', 'PAS')
            ->assertJsonPath('data.es_pasantia', true)
            ->assertJsonPath('data.activa', true)
            ->json('data.id');

        Materia::factory()->create(['codigo' => 'MAT', 'nombre' => 'Matemática', 'area' => 'Ciencias']);
        Materia::factory()->inactiva()->create(['codigo' => 'OLD', 'nombre' => 'Antigua']);

        // Buscar por código y filtrar por activa
        $busqueda = comoUsuario($admin)
            ->getJson(route('academico.materias.index', ['q' => 'PAS', 'activa' => 'true']))
            ->assertOk()
            ->json('data');

        expect(array_column($busqueda, 'id'))->toBe([$id]);

        // Editar y desactivar
        comoUsuario($admin)
            ->patchJson(route('academico.materias.update', $id), [
                'codigo' => 'pas-6',
                'activa' => false,
            ])
            ->assertOk()
            ->assertJsonPath('data.codigo', 'PAS-6')
            ->assertJsonPath('data.activa', false);

        // Borrar materia sin uso
        comoUsuario($admin)
            ->deleteJson(route('academico.materias.destroy', $id))
            ->assertOk();

        expect(Materia::find($id))->toBeNull();
    });

    test('sincroniza el pensum de un grado y bloquea el borrado de una materia en uso', function () {
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $m1 = Materia::factory()->create(['codigo' => 'MAT', 'nombre' => 'Matemática']);
        $m2 = Materia::factory()->create(['codigo' => 'CAST', 'nombre' => 'Castellano']);
        $m3 = Materia::factory()->create(['codigo' => 'ING', 'nombre' => 'Inglés']);
        $admin = usuarioCon(Role::Admin);

        // Sincronización inicial
        comoUsuario($admin)
            ->putJson(route('academico.grados.pensum.sync', $grado->id), [
                'materias' => [
                    ['materia_id' => $m2->id, 'orden' => 2, 'horas_semanales' => 4, 'obligatoria' => true],
                    ['materia_id' => $m1->id, 'orden' => 1, 'horas_semanales' => 6, 'obligatoria' => true],
                ],
            ])
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.materia.codigo', 'MAT')
            ->assertJsonPath('data.1.materia.codigo', 'CAST');

        // Materia duplicada en el payload → 422
        comoUsuario($admin)
            ->putJson(route('academico.grados.pensum.sync', $grado->id), [
                'materias' => [
                    ['materia_id' => $m1->id, 'orden' => 1],
                    ['materia_id' => $m1->id, 'orden' => 2],
                ],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['materias.0.materia_id', 'materias.1.materia_id']);

        // No se puede eliminar una materia que está en algún pensum → 422
        comoUsuario($admin)
            ->deleteJson(route('academico.materias.destroy', $m1->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.materia_en_uso_no_eliminable'));

        // Re-sincronizar: actualiza m1, retira m2, agrega m3
        $pensum = comoUsuario($admin)
            ->putJson(route('academico.grados.pensum.sync', $grado->id), [
                'materias' => [
                    ['materia_id' => $m1->id, 'orden' => 1, 'horas_semanales' => 5, 'obligatoria' => true],
                    ['materia_id' => $m3->id, 'orden' => 2, 'horas_semanales' => 3, 'obligatoria' => false],
                ],
            ])
            ->assertOk()
            ->json('data');

        expect(array_column($pensum, 'materia_id'))->toBe([$m1->id, $m3->id])
            ->and($pensum[0]['horas_semanales'])->toBe(5)
            ->and($pensum[1]['obligatoria'])->toBeFalse();

        // Ahora m2 sí se puede eliminar
        comoUsuario($admin)
            ->deleteJson(route('academico.materias.destroy', $m2->id))
            ->assertOk();
    });
});
