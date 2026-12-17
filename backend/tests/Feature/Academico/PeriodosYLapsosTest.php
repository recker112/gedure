<?php

use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Academico\Lapso;
use App\Models\Academico\PeriodoEscolar;

/**
 * Periodos escolares y lapsos (`/api/v1/academico/periodos` y `/lapsos`,
 * docs/fases/fase-2-academico.md §2.1, §2.2 y §4.1).
 */
describe('permisos', function () {
    test('sin el permiso correspondiente responden 403', function (string $metodo, string $ruta, array $body = []) {
        $periodo = PeriodoEscolar::factory()->conLapsos()->create();
        $lapso = $periodo->lapsos()->firstOrFail();

        $url = str_replace(
            ['{periodo}', '{lapso}'],
            [(string) $periodo->id, (string) $lapso->id],
            $ruta,
        );

        comoUsuario(usuarioCon(Role::Profesor))
            ->json($metodo, $url, $body)
            ->assertForbidden()
            ->assertExactJson(['status' => 403, 'msg' => 'No tienes permiso para realizar esta acción']);
    })->with([
        'GET periodos' => ['GET', '/api/v1/academico/periodos'],
        'GET periodo' => ['GET', '/api/v1/academico/periodos/{periodo}'],
        'POST periodo' => ['POST', '/api/v1/academico/periodos', ['nombre' => '2030-2031', 'fecha_inicio' => '2030-09-15', 'fecha_fin' => '2031-07-15']],
        'PATCH periodo' => ['PATCH', '/api/v1/academico/periodos/{periodo}', ['nombre' => 'Otro']],
        'DELETE periodo' => ['DELETE', '/api/v1/academico/periodos/{periodo}'],
        'POST activar periodo' => ['POST', '/api/v1/academico/periodos/{periodo}/activar'],
        'POST cerrar periodo' => ['POST', '/api/v1/academico/periodos/{periodo}/cerrar'],
        'PATCH lapso' => ['PATCH', '/api/v1/academico/lapsos/{lapso}', ['nombre' => 'Otro']],
        'POST activar lapso' => ['POST', '/api/v1/academico/lapsos/{lapso}/activar'],
        'POST abrir carga' => ['POST', '/api/v1/academico/lapsos/{lapso}/abrir-carga'],
        'POST cerrar carga' => ['POST', '/api/v1/academico/lapsos/{lapso}/cerrar-carga'],
        'POST cerrar lapso' => ['POST', '/api/v1/academico/lapsos/{lapso}/cerrar'],
    ]);
});

describe('alta, listado, ficha, edición y borrado de periodos', function () {
    test('crea un periodo en borrador con 3 lapsos contiguos que cubren su rango', function () {
        $respuesta = comoUsuario(usuarioCon(Permission::AcademicoPeriodoCreate))
            ->postJson(route('academico.periodos.store'), [
                'nombre' => '  2026-2027  ',
                'fecha_inicio' => '2026-09-15',
                'fecha_fin' => '2027-07-15',
            ])
            ->assertCreated()
            ->assertJsonPath('status', 201)
            ->assertJsonPath('data.nombre', '2026-2027')
            ->assertJsonPath('data.estado', EstadoPeriodo::Borrador->value)
            ->assertJsonPath('data.fecha_inicio', '2026-09-15')
            ->assertJsonPath('data.fecha_fin', '2027-07-15')
            ->assertJsonPath('data.secciones_count', 0)
            ->assertJsonPath('data.inscripciones_count', 0);

        $lapsos = $respuesta->json('data.lapsos');
        expect($lapsos)->toHaveCount(3)
            ->and(array_column($lapsos, 'numero'))->toBe([1, 2, 3])
            ->and(array_column($lapsos, 'nombre'))->toBe(['1.er Lapso', '2.º Lapso', '3.er Lapso'])
            ->and(array_column($lapsos, 'estado'))->toBe(['pendiente', 'pendiente', 'pendiente'])
            ->and(array_column($lapsos, 'carga_abierta'))->toBe([false, false, false])
            ->and($lapsos[0]['fecha_inicio'])->toBe('2026-09-15')
            ->and($lapsos[2]['fecha_fin'])->toBe('2027-07-15');

        // Los lapsos son contiguos y válidos (fin >= inicio)
        foreach ($lapsos as $lapso) {
            expect($lapso['fecha_fin'] >= $lapso['fecha_inicio'])->toBeTrue();
        }
    });

    test('crea lapsos válidos incluso en un rango mínimo de 1 día', function () {
        $respuesta = comoUsuario(usuarioCon(Permission::AcademicoPeriodoCreate))
            ->postJson(route('academico.periodos.store'), [
                'nombre' => 'Corto',
                'fecha_inicio' => '2026-09-15',
                'fecha_fin' => '2026-09-16',
            ])
            ->assertCreated();

        $lapsos = $respuesta->json('data.lapsos');
        expect($lapsos)->toHaveCount(3)
            ->and($lapsos[0]['fecha_inicio'])->toBe('2026-09-15')
            ->and($lapsos[2]['fecha_fin'])->toBe('2026-09-16');
    });

    test('rechaza nombre duplicado o fecha_fin menor o igual a fecha_inicio', function () {
        PeriodoEscolar::factory()->create(['nombre' => '2026-2027']);
        $usuario = usuarioCon(Permission::AcademicoPeriodoCreate);

        comoUsuario($usuario)
            ->postJson(route('academico.periodos.store'), [
                'nombre' => '2026-2027',
                'fecha_inicio' => '2026-09-15',
                'fecha_fin' => '2027-07-15',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nombre']);

        comoUsuario($usuario)
            ->postJson(route('academico.periodos.store'), [
                'nombre' => '2027-2028',
                'fecha_inicio' => '2027-09-15',
                'fecha_fin' => '2027-09-15',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['fecha_fin']);
    });

    test('lista periodos más recientes primero y permite filtrar por estado', function () {
        $viejo = PeriodoEscolar::factory()->cerrado()->conLapsos(EstadoLapso::Cerrado)->create([
            'nombre' => '2024-2025',
            'fecha_inicio' => '2024-09-15',
            'fecha_fin' => '2025-07-15',
        ]);
        $activo = PeriodoEscolar::factory()->activo()->conLapsos()->create([
            'nombre' => '2025-2026',
            'fecha_inicio' => '2025-09-15',
            'fecha_fin' => '2026-07-15',
        ]);
        $futuro = PeriodoEscolar::factory()->conLapsos()->create([
            'nombre' => '2026-2027',
            'fecha_inicio' => '2026-09-15',
            'fecha_fin' => '2027-07-15',
        ]);

        $usuario = usuarioCon(Permission::AcademicoPeriodoShow);

        $todos = comoUsuario($usuario)
            ->getJson(route('academico.periodos.index'))
            ->assertOk()
            ->json('data');

        expect(array_column($todos, 'id'))->toBe([$futuro->id, $activo->id, $viejo->id])
            ->and($todos[0]['lapsos'])->toHaveCount(3);

        $filtrados = comoUsuario($usuario)
            ->getJson(route('academico.periodos.index', ['estado' => 'activo']))
            ->assertOk()
            ->json('data');

        expect(array_column($filtrados, 'id'))->toBe([$activo->id]);
    });

    test('muestra la ficha de un periodo y responde 404 si no existe', function () {
        $periodo = PeriodoEscolar::factory()->conLapsos()->create(['nombre' => '2026-2027']);
        $usuario = usuarioCon(Permission::AcademicoPeriodoShow);

        comoUsuario($usuario)
            ->getJson(route('academico.periodos.show', $periodo->id))
            ->assertOk()
            ->assertJsonPath('data.nombre', '2026-2027')
            ->assertJsonCount(3, 'data.lapsos');

        comoUsuario($usuario)
            ->getJson(route('academico.periodos.show', 999999))
            ->assertNotFound()
            ->assertJsonPath('status', 404);
    });

    test('edita nombre y fechas mientras no esté cerrado y valida que abarque sus lapsos', function () {
        $periodo = PeriodoEscolar::factory()->conLapsos()->create([
            'nombre' => '2026-2027',
            'fecha_inicio' => '2026-09-15',
            'fecha_fin' => '2027-07-15',
        ]);
        $usuario = usuarioCon(Permission::AcademicoPeriodoUpdate);

        comoUsuario($usuario)
            ->patchJson(route('academico.periodos.update', $periodo->id), [
                'nombre' => 'Año Escolar 2026-2027',
                'fecha_inicio' => '2026-09-01',
                'fecha_fin' => '2027-07-31',
            ])
            ->assertOk()
            ->assertJsonPath('data.nombre', 'Año Escolar 2026-2027')
            ->assertJsonPath('data.fecha_inicio', '2026-09-01')
            ->assertJsonPath('data.fecha_fin', '2027-07-31');

        // Encoger el rango dejando lapsos fuera → 422
        comoUsuario($usuario)
            ->patchJson(route('academico.periodos.update', $periodo->id), [
                'fecha_inicio' => '2026-10-01',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.periodo_fechas_fuera_lapsos'));

        // Periodo cerrado → 422
        $cerrado = PeriodoEscolar::factory()->cerrado()->conLapsos(EstadoLapso::Cerrado)->create();
        comoUsuario($usuario)
            ->patchJson(route('academico.periodos.update', $cerrado->id), ['nombre' => 'Editado'])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.periodo_cerrado_no_editable'));
    });

    test('solo permite eliminar un periodo en borrador y borra en cascada sus lapsos', function () {
        $borrador = PeriodoEscolar::factory()->conLapsos()->create();
        $activo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $cerrado = PeriodoEscolar::factory()->cerrado()->conLapsos(EstadoLapso::Cerrado)->create();
        $usuario = usuarioCon(Permission::AcademicoPeriodoDestroy);

        comoUsuario($usuario)
            ->deleteJson(route('academico.periodos.destroy', $borrador->id))
            ->assertOk();

        expect(PeriodoEscolar::find($borrador->id))->toBeNull()
            ->and(Lapso::where('periodo_escolar_id', $borrador->id)->count())->toBe(0);

        comoUsuario($usuario)
            ->deleteJson(route('academico.periodos.destroy', $activo->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.periodo_solo_borrador_eliminable'));

        comoUsuario($usuario)
            ->deleteJson(route('academico.periodos.destroy', $cerrado->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.periodo_solo_borrador_eliminable'));
    });
});

describe('ciclo de vida de periodos y lapsos', function () {
    test('como mucho un periodo puede estar activo a la vez', function () {
        $p1 = PeriodoEscolar::factory()->conLapsos()->create();
        $p2 = PeriodoEscolar::factory()->conLapsos()->create();
        $usuario = usuarioCon(Permission::AcademicoPeriodoUpdate);

        comoUsuario($usuario)
            ->postJson(route('academico.periodos.activar', $p1->id))
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoPeriodo::Activo->value);

        expect($p1->fresh()->abierto_at)->not->toBeNull();

        // Activar un segundo periodo mientras el primero sigue activo → 422
        comoUsuario($usuario)
            ->postJson(route('academico.periodos.activar', $p2->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.periodo_ya_hay_activo'));

        // Re-activar uno ya activo → 422
        comoUsuario($usuario)
            ->postJson(route('academico.periodos.activar', $p1->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.periodo_no_borrador_activar'));
    });

    test('secuencia estricta de lapsos (1 -> 2 -> 3), carga de notas y cierre del periodo', function () {
        $admin = usuarioCon(Role::Admin);

        $periodoId = comoUsuario($admin)
            ->postJson(route('academico.periodos.store'), [
                'nombre' => '2026-2027',
                'fecha_inicio' => '2026-09-15',
                'fecha_fin' => '2027-07-15',
            ])
            ->assertCreated()
            ->json('data.id');

        $lapsos = Lapso::where('periodo_escolar_id', $periodoId)->orderBy('numero')->get()->keyBy('numero');

        // No se puede activar un lapso si el periodo está en borrador
        comoUsuario($admin)
            ->postJson(route('academico.lapsos.activar', $lapsos[1]->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.lapso_periodo_no_activo'));

        // Activar periodo
        comoUsuario($admin)
            ->postJson(route('academico.periodos.activar', $periodoId))
            ->assertOk();

        // No se puede activar el 2.º lapso sin cerrar el 1.º
        comoUsuario($admin)
            ->postJson(route('academico.lapsos.activar', $lapsos[2]->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.lapso_anterior_sin_cerrar'));

        // No se puede abrir carga en un lapso pendiente
        comoUsuario($admin)
            ->postJson(route('academico.lapsos.abrir-carga', $lapsos[1]->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.lapso_no_activo_abrir_carga'));

        // Activar 1.er lapso: arranca con carga_abierta = false
        comoUsuario($admin)
            ->postJson(route('academico.lapsos.activar', $lapsos[1]->id))
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoLapso::Activo->value)
            ->assertJsonPath('data.carga_abierta', false);

        // No se puede activar el 2.º mientras el 1.º está activo
        comoUsuario($admin)
            ->postJson(route('academico.lapsos.activar', $lapsos[2]->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.lapso_ya_hay_activo'));

        // Abrir carga, rechazar abrir de nuevo, cerrar carga, volver a abrir (reversible)
        comoUsuario($admin)
            ->postJson(route('academico.lapsos.abrir-carga', $lapsos[1]->id))
            ->assertOk()
            ->assertJsonPath('data.carga_abierta', true);

        comoUsuario($admin)
            ->postJson(route('academico.lapsos.abrir-carga', $lapsos[1]->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.lapso_carga_ya_abierta'));

        comoUsuario($admin)
            ->postJson(route('academico.lapsos.cerrar-carga', $lapsos[1]->id))
            ->assertOk()
            ->assertJsonPath('data.carga_abierta', false);

        comoUsuario($admin)
            ->postJson(route('academico.lapsos.cerrar-carga', $lapsos[1]->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.lapso_carga_ya_cerrada'));

        comoUsuario($admin)
            ->postJson(route('academico.lapsos.abrir-carga', $lapsos[1]->id))
            ->assertOk();

        // Cerrar 1.er lapso fuerza carga_abierta = false y registra cerrado_por
        comoUsuario($admin)
            ->postJson(route('academico.lapsos.cerrar', $lapsos[1]->id))
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoLapso::Cerrado->value)
            ->assertJsonPath('data.carga_abierta', false)
            ->assertJsonPath('data.cerrado_por', $admin->id);

        // No se puede cerrar el periodo si faltan lapsos por cerrar
        comoUsuario($admin)
            ->postJson(route('academico.periodos.cerrar', $periodoId))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.periodo_lapsos_sin_cerrar'));

        // Activar y cerrar 2.º y 3.er lapso en orden
        foreach ([2, 3] as $num) {
            comoUsuario($admin)->postJson(route('academico.lapsos.activar', $lapsos[$num]->id))->assertOk();
            comoUsuario($admin)->postJson(route('academico.lapsos.cerrar', $lapsos[$num]->id))->assertOk();
        }

        // Ahora sí se puede cerrar el periodo
        comoUsuario($admin)
            ->postJson(route('academico.periodos.cerrar', $periodoId))
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoPeriodo::Cerrado->value)
            ->assertJsonPath('data.cerrado_por', $admin->id);

        // Y se puede activar un periodo nuevo tras cerrar el anterior
        $siguiente = PeriodoEscolar::factory()->conLapsos()->create(['nombre' => '2027-2028']);
        comoUsuario($admin)
            ->postJson(route('academico.periodos.activar', $siguiente->id))
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoPeriodo::Activo->value);
    });

    test('editar lapso exige que esté abierto y dentro del rango del periodo', function () {
        $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create([
            'fecha_inicio' => '2026-09-15',
            'fecha_fin' => '2027-07-15',
        ]);
        $lapso = $periodo->lapsos()->where('numero', 1)->firstOrFail();
        $usuario = usuarioCon(Permission::AcademicoPeriodoUpdate, Permission::AcademicoLapsoAbrir, Permission::AcademicoLapsoCerrar);

        // Edición válida dentro del rango
        comoUsuario($usuario)
            ->patchJson(route('academico.lapsos.update', $lapso->id), [
                'nombre' => 'Primer Momento',
                'fecha_inicio' => '2026-09-16',
                'fecha_fin' => '2026-12-10',
            ])
            ->assertOk()
            ->assertJsonPath('data.nombre', 'Primer Momento')
            ->assertJsonPath('data.fecha_inicio', '2026-09-16')
            ->assertJsonPath('data.fecha_fin', '2026-12-10');

        // Fecha fuera del periodo → 422
        comoUsuario($usuario)
            ->patchJson(route('academico.lapsos.update', $lapso->id), [
                'fecha_inicio' => '2026-09-01',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.lapso_fechas_fuera_periodo'));

        // fecha_fin < fecha_inicio → 422
        comoUsuario($usuario)
            ->patchJson(route('academico.lapsos.update', $lapso->id), [
                'fecha_inicio' => '2026-12-15',
                'fecha_fin' => '2026-12-01',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.lapso_fechas_invalidas'));

        // Lapso cerrado no editable → 422
        comoUsuario($usuario)->postJson(route('academico.lapsos.activar', $lapso->id))->assertOk();
        comoUsuario($usuario)->postJson(route('academico.lapsos.cerrar', $lapso->id))->assertOk();

        comoUsuario($usuario)
            ->patchJson(route('academico.lapsos.update', $lapso->id), ['nombre' => 'Intento'])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.lapso_cerrado_no_editable'));
    });

    test('responde 404 para lapsos inexistentes y usa la zona horaria del colegio en config', function () {
        expect(config('app.timezone'))->toBe('UTC')
            ->and(config('app.school_timezone'))->toBe('America/Caracas');

        comoUsuario(usuarioCon(Permission::AcademicoLapsoAbrir))
            ->postJson(route('academico.lapsos.activar', 999999))
            ->assertNotFound()
            ->assertJsonPath('status', 404);
    });
});
