<?php

use App\Enums\Permission;
use App\Enums\Role;
use App\Enums\Usuarios\EstadoEstudiante;
use App\Enums\Usuarios\Nacionalidad;
use App\Enums\Usuarios\Parentesco;
use App\Enums\Usuarios\TipoActividad;
use App\Models\Usuarios\Actividad;
use App\Models\Usuarios\Estudiante;
use Closure;
use Illuminate\Support\Facades\DB;

/**
 * CRUD de estudiantes (`GET/POST/PATCH/DELETE /estudiantes`,
 * `GET /usuarios/{id}/estudiantes` y `estudiantes_count`,
 * docs/fases/fase-1-usuarios.md §4.2 y §4.5).
 */
function datosEstudiante(array $overrides = []): array
{
    return [
        'cedula' => '31234567',
        'nacionalidad' => 'V',
        'nombres' => 'Sofía',
        'apellidos' => 'Ramírez',
        'fecha_nacimiento' => '2014-05-10',
        'sexo' => 'F',
        'estado_nacimiento' => 'Aragua',
        'lugar_nacimiento' => 'Turmero',
        'lateralidad' => 'derecho',
        'direccion' => 'Urb. La Montaña, Calle 3, Casa 12',
        'sector' => 'urbanizacion',
        'tipo_vivienda' => 'casa',
        'zona' => 'urbana',
        'condicion_vivienda' => 'propia_pagada',
        'becado' => false,
        'alojado' => false,
        'estado' => 'activo',
        'observaciones' => 'Alérgica al polen',
        ...$overrides,
    ];
}

describe('permisos', function () {
    test('sin el permiso de cada ruta responde 403', function (string $metodo, string $uri) {
        comoUsuario(usuarioCon(Permission::UsuariosUsuarioShow))
            ->json($metodo, $uri)
            ->assertForbidden();
    })->with([
        'listar' => ['GET', '/api/v1/estudiantes'],
        'ver' => ['GET', '/api/v1/estudiantes/999'],
        'crear' => ['POST', '/api/v1/estudiantes'],
        'editar' => ['PATCH', '/api/v1/estudiantes/999'],
        'borrar' => ['DELETE', '/api/v1/estudiantes/999'],
    ]);
});

describe('GET /estudiantes', function () {
    test('lista activos por defecto con representantes, ordenados por apellidos y nombres, sin N+1', function () {
        $admin = usuarioCon(Role::Admin);
        $rep = usuarioCon(Role::Representante);

        $b = estudianteDe($rep, ['apellidos' => 'Zapata', 'nombres' => 'Ana']);
        $a = Estudiante::factory()->create(['apellidos' => 'Alvarez', 'nombres' => 'Luis']);
        $retirado = Estudiante::factory()->retirado()->create(['apellidos' => 'Méndez', 'nombres' => 'Pedro']);

        $res = comoUsuario($admin)->getJson(route('usuarios.estudiantes.index'))
            ->assertOk()
            ->assertJsonStructure([
                'status',
                'data' => [['id', 'cedula', 'nacionalidad', 'nombres', 'apellidos', 'fecha_nacimiento', 'edad', 'sexo', 'estado', 'representantes']],
                'meta' => ['current_page', 'last_page', 'per_page', 'total', 'from', 'to'],
            ])
            ->assertJsonPath('meta.total', 2);

        expect(array_column($res->json('data'), 'id'))->toBe([$a->id, $b->id])
            ->and($res->json('data.1.representantes.0.id'))->toBe($rep->id)
            ->and($res->json('data.1.representantes.0.parentesco'))->toBe('madre')
            ->and($res->json('data.1.representantes.0.principal'))->toBeTrue();

        // Con estado=todos incluye retirados
        $todos = comoUsuario($admin)->getJson(route('usuarios.estudiantes.index', ['estado' => 'todos']))->assertOk();
        expect(array_column($todos->json('data'), 'id'))->toContain($retirado->id);

        // Con sin_representante=1 devuelve solo los que no tienen vínculos
        $sinRep = comoUsuario($admin)->getJson(route('usuarios.estudiantes.index', ['sin_representante' => 1]))->assertOk();
        expect(array_column($sinRep->json('data'), 'id'))->toBe([$a->id]);

        // Consultas constantes (sin N+1)
        $contar = function () use ($admin) {
            $token = tokenDefinitivo($admin);
            DB::flushQueryLog();
            DB::enableQueryLog();
            conToken($token)->getJson(route('usuarios.estudiantes.index', ['per_page' => 100]))->assertOk();
            DB::disableQueryLog();

            return count(DB::getQueryLog());
        };

        $pocas = $contar();
        foreach (range(1, 10) as $i) {
            estudianteDe(usuarioCon(Role::Representante));
        }
        expect($contar())->toBe($pocas);
    });

    test('q busca por nombres, apellidos y cédula', function (string $q) {
        $admin = usuarioCon(Role::Admin);
        $buscado = Estudiante::factory()->create([
            'nombres' => 'Valentina',
            'apellidos' => 'Castellanos',
            'cedula' => '33445566',
        ]);
        Estudiante::factory()->count(3)->create();

        $res = comoUsuario($admin)->getJson(route('usuarios.estudiantes.index', ['q' => $q]))->assertOk();
        expect(array_column($res->json('data'), 'id'))->toBe([$buscado->id]);
    })->with([
        'nombres' => 'valen',
        'apellidos' => 'castella',
        'cédula' => '334455',
    ]);
});

describe('GET /estudiantes/{id}', function () {
    test('devuelve la ficha completa o 404 si no existe', function () {
        $admin = usuarioCon(Role::Admin);
        $estudiante = Estudiante::factory()->create();

        comoUsuario($admin)->getJson(route('usuarios.estudiantes.show', $estudiante->id))
            ->assertOk()
            ->assertJsonPath('data.id', $estudiante->id)
            ->assertJsonPath('data.cedula', $estudiante->cedula);

        comoUsuario($admin)->getJson(route('usuarios.estudiantes.show', 99999))
            ->assertNotFound()
            ->assertExactJson(['status' => 404, 'msg' => 'El estudiante no existe']);
    });
});

describe('POST /estudiantes', function () {
    test('crea un estudiante normalizando cédula escolar de hasta 12 dígitos y vincula representantes iniciales', function () {
        $admin = usuarioCon(Role::Admin);
        $madre = usuarioCon(Role::Representante);
        $padre = usuarioCon(Role::Representante);

        $res = comoUsuario($admin)->postJson(route('usuarios.estudiantes.store'), datosEstudiante([
            'cedula' => 'V-114.234.567.890',
            'representantes' => [
                ['user_id' => $madre->id, 'parentesco' => 'madre', 'principal' => true],
                ['user_id' => $padre->id, 'parentesco' => 'padre', 'principal' => false],
            ],
        ]))
            ->assertCreated()
            ->assertJsonPath('status', 201)
            ->assertJsonPath('data.cedula', '114234567890')
            ->assertJsonCount(2, 'data.representantes');

        $id = $res->json('data.id');
        expect(Actividad::where('user_id', $madre->id)->sole()->tipo)->toBe(TipoActividad::EstudianteVinculado)
            ->and(Actividad::where('user_id', $padre->id)->sole()->tipo)->toBe(TipoActividad::EstudianteVinculado);

        // `estudiantes_count` y `GET /usuarios/{id}/estudiantes` reflejan el vínculo
        comoUsuario($admin)->getJson(route('usuarios.usuarios.show', $madre->id))
            ->assertOk()
            ->assertJsonPath('data.estudiantes_count', 1);

        comoUsuario($admin)->getJson(route('usuarios.usuarios.estudiantes', $madre->id))
            ->assertOk()
            ->assertJsonPath('data.0.estudiante.id', $id)
            ->assertJsonPath('data.0.parentesco', 'madre')
            ->assertJsonPath('data.0.principal', true);
    });

    test('limpia estado_nacimiento si la nacionalidad es extranjera (E)', function () {
        $admin = usuarioCon(Role::Admin);

        comoUsuario($admin)->postJson(route('usuarios.estudiantes.store'), datosEstudiante([
            'nacionalidad' => 'E',
            'cedula' => 'e-84.123.456',
            'estado_nacimiento' => 'Aragua',
        ]))
            ->assertCreated()
            ->assertJsonPath('data.nacionalidad', 'E')
            ->assertJsonPath('data.cedula', 'E84123456')
            ->assertJsonPath('data.estado_nacimiento', null);
    });

    test('valida obligatorios, cédula única, fecha no futura y enums', function (array|Closure $overrides, string $campo) {
        Estudiante::factory()->create(['cedula' => '39999999']);
        $admin = usuarioCon(Role::Admin);
        $datos = is_callable($overrides) ? $overrides() : $overrides;

        comoUsuario($admin)->postJson(route('usuarios.estudiantes.store'), datosEstudiante($datos))
            ->assertUnprocessable()
            ->assertJsonValidationErrors($campo);
    })->with([
        'sin nombres' => [['nombres' => ''], 'nombres'],
        'sin apellidos' => [['apellidos' => ''], 'apellidos'],
        'cédula repetida' => [['cedula' => '39999999'], 'cedula'],
        'cédula más de 12 dígitos' => [['cedula' => '1234567890123'], 'cedula'],
        'fecha futura' => [fn () => ['fecha_nacimiento' => now()->addDay()->toDateString()], 'fecha_nacimiento'],
        'sexo inválido' => [['sexo' => 'X'], 'sexo'],
        'estado inválido' => [['estado' => 'suspendido'], 'estado'],
        'tipo_vivienda inválido' => [['tipo_vivienda' => 'castillo'], 'tipo_vivienda'],
        'dirección inválida' => [['direccion' => 'casa'], 'direccion'],
    ]);

    test('rechaza con 422 más de un principal, representante sin rol o cuenta dada de baja', function () {
        $admin = usuarioCon(Role::Admin);
        $rep1 = usuarioCon(Role::Representante);
        $rep2 = usuarioCon(Role::Representante);
        $profesor = usuarioCon(Role::Profesor);
        $baja = usuarioCon(Role::Representante);
        $baja->delete();

        comoUsuario($admin)->postJson(route('usuarios.estudiantes.store'), datosEstudiante([
            'cedula' => '31000001',
            'representantes' => [
                ['user_id' => $rep1->id, 'parentesco' => 'madre', 'principal' => true],
                ['user_id' => $rep2->id, 'parentesco' => 'padre', 'principal' => true],
            ],
        ]))
            ->assertUnprocessable()
            ->assertExactJson(['status' => 422, 'msg' => 'Un estudiante solo puede tener un representante principal']);

        comoUsuario($admin)->postJson(route('usuarios.estudiantes.store'), datosEstudiante([
            'cedula' => '31000002',
            'representantes' => [['user_id' => $profesor->id, 'parentesco' => 'padre']],
        ]))
            ->assertUnprocessable()
            ->assertExactJson(['status' => 422, 'msg' => 'La persona debe tener el rol de representante para poder vincularla']);

        comoUsuario($admin)->postJson(route('usuarios.estudiantes.store'), datosEstudiante([
            'cedula' => '31000003',
            'representantes' => [['user_id' => $baja->id, 'parentesco' => 'madre']],
        ]))
            ->assertUnprocessable()
            ->assertExactJson(['status' => 422, 'msg' => 'No se puede vincular a una cuenta dada de baja']);

        expect(Estudiante::count())->toBe(0);
    });
});

describe('PATCH y DELETE /estudiantes/{id}', function () {
    test('actualiza solo los campos enviados y permite cambiar a retirado', function () {
        $admin = usuarioCon(Role::Admin);
        $estudiante = Estudiante::factory()->create(['nombres' => 'Diego', 'estado' => EstadoEstudiante::Activo]);

        comoUsuario($admin)->patchJson(route('usuarios.estudiantes.update', $estudiante->id), [
            'nombres' => 'Diego Alejandro',
            'estado' => 'retirado',
            'nacionalidad' => Nacionalidad::Extranjera->value,
        ])
            ->assertOk()
            ->assertJsonPath('data.nombres', 'Diego Alejandro')
            ->assertJsonPath('data.estado', 'retirado')
            ->assertJsonPath('data.estado_nacimiento', null);
    });

    test('elimina un estudiante y sus vínculos en cascada', function () {
        $admin = usuarioCon(Role::Admin);
        $rep = usuarioCon(Role::Representante);
        $estudiante = estudianteDe($rep, parentesco: Parentesco::Padre);

        comoUsuario($admin)->deleteJson(route('usuarios.estudiantes.destroy', $estudiante->id))
            ->assertOk()
            ->assertExactJson(['status' => 200, 'msg' => 'Estudiante eliminado']);

        expect(Estudiante::find($estudiante->id))->toBeNull()
            ->and($rep->estudiantes()->count())->toBe(0);
    });
});
