<?php

use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Models\Usuarios\Estudiante;

/**
 * Módulo `mis-estudiantes` (`GET /mis-estudiantes`, `GET /mis-estudiantes/{id}`
 * y `user.tiene_estudiantes` en el payload de sesión,
 * docs/fases/fase-1-usuarios.md §4.6 y decisión 14).
 */
describe('permisos', function () {
    test('sin mis-estudiantes.estudiante.show responden 403', function (string $uri) {
        comoUsuario(usuarioCon(Role::Profesor))
            ->getJson($uri)
            ->assertForbidden();
    })->with([
        'listado' => '/api/v1/mis-estudiantes',
        'ficha' => '/api/v1/mis-estudiantes/1',
    ]);
});

describe('GET /mis-estudiantes y GET /mis-estudiantes/{id}', function () {
    test('devuelve solo los estudiantes vinculados al representante en sesión, con vista reducida', function () {
        $madre = usuarioCon(Role::Representante);
        $madre->forceFill(['name' => 'Elena Ríos'])->save();
        $padre = usuarioCon(Role::Representante);
        $padre->forceFill(['name' => 'Carlos Ríos', 'email' => 'privado@colegio.test', 'telefono' => '0412-9998877'])->save();
        $otroRep = usuarioCon(Role::Representante);

        $propio = estudianteDe($madre, [
            'nombres' => 'Camila',
            'apellidos' => 'Ríos',
            'observaciones' => 'Nota interna confidencial',
        ], parentesco: Parentesco::Madre, principal: true);
        $propio->representantes()->attach($padre->id, ['parentesco' => 'padre', 'principal' => false]);

        $ajeno = estudianteDe($otroRep, ['nombres' => 'Pedro', 'apellidos' => 'Ajeno']);

        $listado = comoUsuario($madre)->getJson(route('mis-estudiantes.estudiante.index'))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $propio->id)
            ->assertJsonPath('data.0.parentesco', 'madre')
            ->assertJsonPath('data.0.principal', true);

        $item = $listado->json('data.0');
        expect($item)->not->toHaveKey('observaciones')
            ->and($item['representantes'])->toEqual([
                ['name' => 'Elena Ríos', 'parentesco' => 'madre', 'principal' => true],
                ['name' => 'Carlos Ríos', 'parentesco' => 'padre', 'principal' => false],
            ]);

        // Ficha propia: 200 sin observaciones
        $ficha = comoUsuario($madre)->getJson(route('mis-estudiantes.estudiante.show', $propio->id))
            ->assertOk()
            ->assertJsonPath('data.id', $propio->id);
        expect($ficha->json('data'))->not->toHaveKey('observaciones');

        // Estudiante ajeno o inexistente: 404 (no revela existencia)
        comoUsuario($madre)->getJson(route('mis-estudiantes.estudiante.show', $ajeno->id))
            ->assertNotFound()
            ->assertExactJson(['status' => 404, 'msg' => 'El estudiante no existe']);

        comoUsuario($madre)->getJson(route('mis-estudiantes.estudiante.show', 99999))
            ->assertNotFound();
    });

    test('con el permiso pero sin estudiantes vinculados devuelve []', function () {
        $admin = usuarioCon(Role::Admin);
        Estudiante::factory()->create();

        comoUsuario($admin)->getJson(route('mis-estudiantes.estudiante.index'))
            ->assertOk()
            ->assertExactJson(['status' => 200, 'data' => []]);
    });
});

describe('tiene_estudiantes en sesión (decisión 14)', function () {
    test('es false para quien no tiene vínculos (incluido admin) y true para quien tiene al menos uno', function () {
        $admin = usuarioCon(Role::Admin);
        $rep = usuarioCon(Role::Representante);
        estudianteDe($rep);

        comoUsuario($admin)->postJson(route('auth.relogin'))
            ->assertOk()
            ->assertJsonPath('user.tiene_estudiantes', false);

        comoUsuario($rep)->postJson(route('auth.relogin'))
            ->assertOk()
            ->assertJsonPath('user.tiene_estudiantes', true);

        // Un admin que también tiene un estudiante vinculado sí recibe true
        estudianteDe($admin);
        comoUsuario($admin)->postJson(route('auth.relogin'))
            ->assertOk()
            ->assertJsonPath('user.tiene_estudiantes', true);
    });
});
