<?php

use App\Enums\Permission;
use App\Enums\Role;
use App\Enums\Usuarios\TipoActividad;
use App\Models\Usuarios\Actividad;
use App\Models\Usuarios\Estudiante;

/**
 * Vínculos representante-estudiante (`POST/PATCH/DELETE /estudiantes/{id}/representantes`,
 * docs/fases/fase-1-usuarios.md §4.5).
 */
describe('vínculos estudiante-representante', function () {
    test('sin usuarios.estudiante.update responden 403', function (string $metodo, string $uri) {
        comoUsuario(usuarioCon(Permission::UsuariosEstudianteShow))
            ->json($metodo, $uri)
            ->assertForbidden();
    })->with([
        'vincular' => ['POST', '/api/v1/estudiantes/1/representantes'],
        'actualizar' => ['PATCH', '/api/v1/estudiantes/1/representantes/1'],
        'desvincular' => ['DELETE', '/api/v1/estudiantes/1/representantes/1'],
    ]);

    test('vincula un representante, escribe bitácora y mueve la marca de principal al nuevo', function () {
        $admin = usuarioCon(Role::Admin);
        $madre = usuarioCon(Role::Representante);
        $padre = usuarioCon(Role::Representante);
        $estudiante = estudianteDe($madre, ['nombres' => 'Lucía', 'apellidos' => 'Mendoza'], principal: true);

        $res = comoUsuario($admin)->postJson(route('usuarios.estudiantes.representantes.store', $estudiante->id), [
            'user_id' => $padre->id,
            'parentesco' => 'padre',
            'principal' => true,
        ])
            ->assertOk()
            ->assertJsonPath('msg', 'Representante vinculado')
            ->assertJsonCount(2, 'data.representantes');

        $porId = collect($res->json('data.representantes'))->keyBy('id');
        expect($porId[$padre->id]['principal'])->toBeTrue()
            ->and($porId[$madre->id]['principal'])->toBeFalse();

        $evento = Actividad::where('user_id', $padre->id)->sole();
        expect($evento->tipo)->toBe(TipoActividad::EstudianteVinculado)
            ->and($evento->actor_id)->toBe($admin->id)
            ->and($evento->meta)->toBe([
                'estudiante_id' => $estudiante->id,
                'nombre' => 'Lucía Mendoza',
                'parentesco' => 'padre',
            ])
            ->and($evento->titulo())->toBe('Estudiante Lucía Mendoza vinculado');
    });

    test('rechaza 404 si no existe estudiante o usuario y 422 si ya vinculado, sin rol o de baja', function () {
        $admin = usuarioCon(Role::Admin);
        $madre = usuarioCon(Role::Representante);
        $profesor = usuarioCon(Role::Profesor);
        $baja = usuarioCon(Role::Representante);
        $baja->delete();
        $estudiante = estudianteDe($madre);

        comoUsuario($admin)->postJson(route('usuarios.estudiantes.representantes.store', 9999), [
            'user_id' => $madre->id,
            'parentesco' => 'madre',
        ])->assertNotFound();

        comoUsuario($admin)->postJson(route('usuarios.estudiantes.representantes.store', $estudiante->id), [
            'user_id' => 9999,
            'parentesco' => 'madre',
        ])->assertNotFound();

        comoUsuario($admin)->postJson(route('usuarios.estudiantes.representantes.store', $estudiante->id), [
            'user_id' => $madre->id,
            'parentesco' => 'madre',
        ])->assertUnprocessable()->assertExactJson(['status' => 422, 'msg' => 'Esta persona ya está vinculada como representante de este estudiante']);

        comoUsuario($admin)->postJson(route('usuarios.estudiantes.representantes.store', $estudiante->id), [
            'user_id' => $profesor->id,
            'parentesco' => 'padre',
        ])->assertUnprocessable()->assertExactJson(['status' => 422, 'msg' => 'La persona debe tener el rol de representante para poder vincularla']);

        comoUsuario($admin)->postJson(route('usuarios.estudiantes.representantes.store', $estudiante->id), [
            'user_id' => $baja->id,
            'parentesco' => 'tia',
        ])->assertUnprocessable()->assertExactJson(['status' => 422, 'msg' => 'No se puede vincular a una cuenta dada de baja']);
    });

    test('actualiza parentesco y bandera principal del vínculo; 404 si no existe', function () {
        $admin = usuarioCon(Role::Admin);
        $madre = usuarioCon(Role::Representante);
        $abuela = usuarioCon(Role::Representante);
        $estudiante = estudianteDe($madre, principal: true);
        $estudiante->representantes()->attach($abuela->id, ['parentesco' => 'otro', 'principal' => false]);

        $res = comoUsuario($admin)->patchJson(route('usuarios.estudiantes.representantes.update', [$estudiante->id, $abuela->id]), [
            'parentesco' => 'abuela',
            'principal' => true,
        ])
            ->assertOk()
            ->assertJsonPath('msg', 'Vínculo actualizado');

        $porId = collect($res->json('data.representantes'))->keyBy('id');
        expect($porId[$abuela->id]['parentesco'])->toBe('abuela')
            ->and($porId[$abuela->id]['principal'])->toBeTrue()
            ->and($porId[$madre->id]['principal'])->toBeFalse();

        comoUsuario($admin)->patchJson(route('usuarios.estudiantes.representantes.update', [$estudiante->id, 9999]), [
            'parentesco' => 'tio',
        ])->assertNotFound();
    });

    test('desvincula al representante, escribe bitácora y puede dejar al estudiante sin principal', function () {
        $admin = usuarioCon(Role::Admin);
        $madre = usuarioCon(Role::Representante);
        $estudiante = estudianteDe($madre, ['nombres' => 'Mateo', 'apellidos' => 'Silva'], principal: true);

        comoUsuario($admin)->deleteJson(route('usuarios.estudiantes.representantes.destroy', [$estudiante->id, $madre->id]))
            ->assertOk()
            ->assertJsonPath('msg', 'Representante desvinculado')
            ->assertJsonCount(0, 'data.representantes');

        expect($estudiante->fresh()->representantePrincipal())->toBeNull();

        $evento = Actividad::where('user_id', $madre->id)->sole();
        expect($evento->tipo)->toBe(TipoActividad::EstudianteDesvinculado)
            ->and($evento->actor_id)->toBe($admin->id)
            ->and($evento->titulo())->toBe('Estudiante Mateo Silva desvinculado');

        comoUsuario($admin)->deleteJson(route('usuarios.estudiantes.representantes.destroy', [$estudiante->id, $madre->id]))
            ->assertNotFound();
    });
});
