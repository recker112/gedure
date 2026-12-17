<?php

use App\Enums\Permission;
use App\Enums\QueueName;
use App\Enums\Role;
use App\Enums\Usuarios\EstadoFilaImportacion;
use App\Enums\Usuarios\EstadoImportacion;
use App\Enums\Usuarios\TipoActividad;
use App\Enums\Usuarios\TipoImportacion;
use App\Jobs\Usuarios\AplicarImportacion;
use App\Jobs\Usuarios\ValidarImportacion;
use App\Mail\Usuarios\ActivacionImportacionMail;
use App\Models\User;
use App\Models\Usuarios\Actividad;
use App\Models\Usuarios\Estudiante;
use App\Models\Usuarios\Importacion;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

/**
 * Flujo completo de importación masiva (docs/fases/fase-1-usuarios.md §4.7 y §7):
 * subida, encolado, validación por fila y entre filas, cabeceras faltantes,
 * confirmación con `GrantGuard`, aplicación idempotente, `actualizar_existentes`,
 * activación en cola `emails`, fila fallida aislada, CSV de errores, descarte y
 * `model:prune`.
 */
describe('importación masiva', function () {
    test('subir archivo responde 202 validando y encola ValidarImportacion en la cola default', function () {
        Storage::fake('local');
        Queue::fake();

        $admin = usuarioCon(Role::Admin);
        $archivo = archivoImportacion([
            [
                'cedula' => '20111222',
                'nombre' => 'Ana Prof',
                'correo' => 'ana.prof@ejemplo.com',
                'telefono' => '0412-1112233',
                'sexo' => 'F',
                'rol' => 'profesor',
            ],
        ]);

        $res = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::Personal->value,
                'archivo' => $archivo,
            ])
            ->assertStatus(202)
            ->assertJsonPath('data.estado', EstadoImportacion::Validando->value)
            ->assertJsonPath('data.tipo', TipoImportacion::Personal->value);

        $importacion = Importacion::findOrFail($res->json('data.id'));
        Storage::disk('local')->assertExists($importacion->archivo);

        Queue::assertPushedOn(QueueName::Default->value, ValidarImportacion::class, fn ($job) => $job->importacionId === $importacion->id);
    });

    test('cabeceras obligatorias faltantes marcan la importación como fallida con el detalle', function () {
        Storage::fake('local');
        config()->set('queue.default', 'sync');

        $admin = usuarioCon(Role::Admin);
        $archivo = archivoImportacion([
            ['cedula' => '20111222', 'nombre' => 'Solo Nombre'],
        ]);

        $id = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::Personal->value,
                'archivo' => $archivo,
            ])
            ->assertStatus(202)
            ->json('data.id');

        $res = comoUsuario($admin)
            ->getJson("/api/v1/importaciones/{$id}")
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoImportacion::Fallida->value);

        expect($res->json('data.error'))->toContain('correo')->toContain('rol');
    });

    test('valida errores por fila y entre filas sin escribir en usuarios ni estudiantes', function () {
        Storage::fake('local');
        config()->set('queue.default', 'sync');

        $admin = usuarioCon(Role::Admin);
        User::factory()->create([
            'username' => '19000111',
            'email' => 'ocupado@ejemplo.com',
        ]);

        $archivo = archivoImportacion([
            // Fila 2: válida (estudiante 1 + madre principal)
            [
                'estudiante_cedula' => '11500001',
                'estudiante_nacionalidad' => 'V',
                'estudiante_nombres' => 'Diego',
                'estudiante_apellidos' => 'Méndez',
                'estudiante_fecha_nacimiento' => '12/04/2012',
                'estudiante_sexo' => 'M',
                'estudiante_direccion' => 'Calle 5, Casa 2, Centro',
                'representante_cedula' => '15000001',
                'representante_nombre' => 'Laura Méndez',
                'representante_correo' => 'laura@ejemplo.com',
                'representante_telefono' => '0412-1000001',
                'representante_sexo' => 'F',
                'parentesco' => 'madre',
                'principal' => 'si',
            ],
            // Fila 3: mismo estudiante con datos distintos + segundo principal
            [
                'estudiante_cedula' => '11500001',
                'estudiante_nacionalidad' => 'V',
                'estudiante_nombres' => 'Diego Otro',
                'estudiante_apellidos' => 'Méndez',
                'estudiante_fecha_nacimiento' => '12/04/2012',
                'estudiante_sexo' => 'M',
                'estudiante_direccion' => '',
                'representante_cedula' => '15000002',
                'representante_nombre' => 'Pedro Méndez',
                'representante_correo' => 'pedro@ejemplo.com',
                'representante_telefono' => '',
                'representante_sexo' => 'M',
                'parentesco' => 'padre',
                'principal' => 'si',
            ],
            // Fila 4: representante sin correo (decisión 2)
            [
                'estudiante_cedula' => '11500002',
                'estudiante_nacionalidad' => 'V',
                'estudiante_nombres' => 'Valeria',
                'estudiante_apellidos' => 'Soto',
                'estudiante_fecha_nacimiento' => '01/02/2013',
                'estudiante_sexo' => 'F',
                'estudiante_direccion' => '',
                'representante_cedula' => '15000003',
                'representante_nombre' => 'Elena Soto',
                'representante_correo' => '',
                'representante_telefono' => '',
                'representante_sexo' => 'F',
                'parentesco' => 'madre',
                'principal' => 'si',
            ],
            // Fila 5: correo perteneciente a otra cuenta en BD + fecha futura
            [
                'estudiante_cedula' => '11500003',
                'estudiante_nacionalidad' => 'V',
                'estudiante_nombres' => 'Lucas',
                'estudiante_apellidos' => 'Lara',
                'estudiante_fecha_nacimiento' => '01/01/2099',
                'estudiante_sexo' => 'M',
                'estudiante_direccion' => '',
                'representante_cedula' => '15000004',
                'representante_nombre' => 'José Lara',
                'representante_correo' => 'ocupado@ejemplo.com',
                'representante_telefono' => '',
                'representante_sexo' => 'M',
                'parentesco' => 'padre',
                'principal' => 'no',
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
            ->assertJsonPath('data.resumen.filas', 4)
            ->assertJsonPath('data.resumen.validas', 1)
            ->assertJsonPath('data.resumen.con_error', 3)
            ->assertJsonPath('data.resumen.usuarios_nuevos', 1)
            ->assertJsonPath('data.resumen.estudiantes_nuevos', 1)
            ->assertJsonPath('data.resumen.vinculos_nuevos', 1);

        // Nada escrito aún en BD
        expect(Estudiante::where('cedula', '11500001')->exists())->toBeFalse();
        expect(User::where('username', '15000001')->exists())->toBeFalse();

        // Filas con error consultables y filtrables
        $filasError = comoUsuario($admin)
            ->getJson("/api/v1/importaciones/{$id}/filas?estado=error")
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->json('data');

        expect($filasError[0]['errores'])->toHaveKeys(['estudiante_cedula', 'principal']);
        expect($filasError[1]['errores'])->toHaveKey('representante_correo');
        expect($filasError[2]['errores'])->toHaveKeys(['estudiante_fecha_nacimiento', 'representante_correo']);

        // Descarga del CSV de errores
        $csv = comoUsuario($admin)
            ->get("/api/v1/importaciones/{$id}/errores")
            ->assertOk()
            ->streamedContent();

        expect(str_starts_with($csv, "\xEF\xBB\xBF"))->toBeTrue();
        $lineas = array_values(array_filter(explode("\n", str_replace("\r", '', substr($csv, 3)))));
        expect($lineas)->toHaveCount(4); // cabecera + 3 filas con error
        expect(str_getcsv($lineas[0], ';'))->toContain('errores');
    });

    test('personal rechaza roles privilegiados (admin y owner)', function () {
        Storage::fake('local');
        config()->set('queue.default', 'sync');

        $admin = usuarioCon(Role::Admin);
        $archivo = archivoImportacion([
            ['cedula' => '21000001', 'nombre' => 'Intento Admin', 'correo' => 'a@ejemplo.com', 'telefono' => '', 'sexo' => 'M', 'rol' => 'admin'],
            ['cedula' => '21000002', 'nombre' => 'Intento Owner', 'correo' => 'o@ejemplo.com', 'telefono' => '', 'sexo' => 'F', 'rol' => 'owner'],
        ]);

        $id = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::Personal->value,
                'archivo' => $archivo,
            ])
            ->assertStatus(202)
            ->json('data.id');

        comoUsuario($admin)
            ->getJson("/api/v1/importaciones/{$id}")
            ->assertOk()
            ->assertJsonPath('data.resumen.validas', 0)
            ->assertJsonPath('data.resumen.con_error', 2);

        // No se puede confirmar sin filas válidas
        comoUsuario($admin)
            ->postJson("/api/v1/importaciones/{$id}/confirmar")
            ->assertUnprocessable();
    });

    test('confirmar aplica GrantGuard (403) antes de encolar AplicarImportacion', function () {
        Storage::fake('local');

        // Tiene permiso de importar pero NO `mis-estudiantes.estudiante.show`,
        // por lo que no puede conceder el rol `representante`.
        $operador = usuarioCon(Permission::UsuariosUsuarioImportar);

        $archivo = archivoImportacion([
            [
                'estudiante_cedula' => '11600001',
                'estudiante_nacionalidad' => 'V',
                'estudiante_nombres' => 'Sara',
                'estudiante_apellidos' => 'Gil',
                'estudiante_fecha_nacimiento' => '10/06/2012',
                'estudiante_sexo' => 'F',
                'estudiante_direccion' => '',
                'representante_cedula' => '16000001',
                'representante_nombre' => 'Marta Gil',
                'representante_correo' => 'marta.gil@ejemplo.com',
                'representante_telefono' => '',
                'representante_sexo' => 'F',
                'parentesco' => 'madre',
                'principal' => 'si',
            ],
        ]);

        config()->set('queue.default', 'sync');
        $id = comoUsuario($operador)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::RepresentantesEstudiantes->value,
                'archivo' => $archivo,
            ])
            ->assertStatus(202)
            ->json('data.id');

        Queue::fake();

        comoUsuario($operador)
            ->postJson("/api/v1/importaciones/{$id}/confirmar")
            ->assertForbidden();

        Queue::assertNotPushed(AplicarImportacion::class);
    });

    test('confirmar encola AplicarImportacion en la cola default', function () {
        Storage::fake('local');
        config()->set('queue.default', 'sync');

        $admin = usuarioCon(Role::Admin);
        $id = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::Personal->value,
                'archivo' => archivoImportacion([
                    ['cedula' => '20555666', 'nombre' => 'Profe Cola', 'correo' => 'cola@ejemplo.com', 'telefono' => '', 'sexo' => 'M', 'rol' => 'profesor'],
                ]),
            ])
            ->assertStatus(202)
            ->json('data.id');

        Queue::fake();

        comoUsuario($admin)
            ->postJson("/api/v1/importaciones/{$id}/confirmar", [
                'actualizar_existentes' => false,
                'enviar_activacion' => true,
            ])
            ->assertStatus(202)
            ->assertJsonPath('data.estado', EstadoImportacion::Aplicando->value);

        Queue::assertPushedOn(QueueName::Default->value, AplicarImportacion::class, fn ($job) => $job->importacionId === $id);
    });

    test('confirmar aplica idempotentemente y respeta actualizar_existentes y enviar_activacion', function () {
        Storage::fake('local');
        Mail::fake();
        config()->set('queue.default', 'sync');

        $admin = usuarioCon(Role::Admin);

        $filas = [
            [
                'estudiante_cedula' => '11700001',
                'estudiante_nacionalidad' => 'V',
                'estudiante_nombres' => 'Elena',
                'estudiante_apellidos' => 'Torres',
                'estudiante_fecha_nacimiento' => '14/05/2011',
                'estudiante_sexo' => 'F',
                'estudiante_direccion' => 'Av. Lara, Casa 1, Centro',
                'representante_cedula' => '17000001',
                'representante_nombre' => 'Carlos Torres',
                'representante_correo' => 'carlos.torres@ejemplo.com',
                'representante_telefono' => '0412-7778899',
                'representante_sexo' => 'M',
                'parentesco' => 'padre',
                'principal' => 'si',
            ],
        ];

        // 1) Primera subida y confirmación con envío de activación
        $id1 = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::RepresentantesEstudiantes->value,
                'archivo' => archivoImportacion($filas),
            ])
            ->assertStatus(202)
            ->json('data.id');

        comoUsuario($admin)
            ->postJson("/api/v1/importaciones/{$id1}/confirmar", [
                'actualizar_existentes' => false,
                'enviar_activacion' => true,
            ])
            ->assertStatus(202);

        comoUsuario($admin)
            ->getJson("/api/v1/importaciones/{$id1}")
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoImportacion::Completada->value)
            ->assertJsonPath('data.resumen.aplicadas', 1)
            ->assertJsonPath('data.resumen.usuarios_creados', 1)
            ->assertJsonPath('data.resumen.estudiantes_creados', 1)
            ->assertJsonPath('data.resumen.vinculos_creados', 1);

        $rep = User::where('username', '17000001')->firstOrFail();
        expect($rep->hasRole(Role::Representante))->toBeTrue();
        expect($rep->isActivated())->toBeFalse();
        expect(Actividad::where('user_id', $rep->id)->where('tipo', TipoActividad::Importado->value)->exists())->toBeTrue();
        expect(Actividad::where('user_id', $rep->id)->where('tipo', TipoActividad::EstudianteVinculado->value)->exists())->toBeTrue();

        // Correo de activación encolado con la variante de cola `emails` (no `high`)
        Mail::assertQueued(ActivacionImportacionMail::class, fn (ActivacionImportacionMail $mail) => $mail->hasTo('carlos.torres@ejemplo.com'));

        // 2) Segunda subida (idempotencia): sin `actualizar_existentes`, no pisa ni duplica ni reenvía correo
        Mail::fake();
        $filasModificadas = $filas;
        $filasModificadas[0]['representante_nombre'] = 'Carlos Torres Editado';
        $filasModificadas[0]['estudiante_nombres'] = 'Elena Editada';

        $id2 = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::RepresentantesEstudiantes->value,
                'archivo' => archivoImportacion($filasModificadas),
            ])
            ->assertStatus(202)
            ->json('data.id');

        comoUsuario($admin)
            ->getJson("/api/v1/importaciones/{$id2}")
            ->assertOk()
            ->assertJsonPath('data.resumen.usuarios_existentes', 1)
            ->assertJsonPath('data.resumen.estudiantes_existentes', 1)
            ->assertJsonPath('data.resumen.vinculos_nuevos', 0);

        comoUsuario($admin)
            ->postJson("/api/v1/importaciones/{$id2}/confirmar", [
                'actualizar_existentes' => false,
                'enviar_activacion' => true,
            ])
            ->assertStatus(202);

        expect(User::where('username', '17000001')->count())->toBe(1);
        expect(Estudiante::where('cedula', '11700001')->count())->toBe(1);
        expect($rep->fresh()->name)->toBe('Carlos Torres');
        expect(Estudiante::where('cedula', '11700001')->firstOrFail()->nombres)->toBe('Elena');
        Mail::assertNothingQueued();

        // 3) Tercera subida con `actualizar_existentes: true`: sí actualiza los existentes
        $id3 = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::RepresentantesEstudiantes->value,
                'archivo' => archivoImportacion($filasModificadas),
            ])
            ->assertStatus(202)
            ->json('data.id');

        comoUsuario($admin)
            ->postJson("/api/v1/importaciones/{$id3}/confirmar", [
                'actualizar_existentes' => true,
                'enviar_activacion' => false,
            ])
            ->assertStatus(202);

        expect($rep->fresh()->name)->toBe('Carlos Torres Editado');
        expect(Estudiante::where('cedula', '11700001')->firstOrFail()->nombres)->toBe('Elena Editada');
    });

    test('una fila que falla al aplicar queda fallida sin detener al resto', function () {
        Storage::fake('local');
        config()->set('queue.default', 'sync');

        $admin = usuarioCon(Role::Admin);

        $id = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::Personal->value,
                'archivo' => archivoImportacion([
                    ['cedula' => '22000001', 'nombre' => 'Primero', 'correo' => 'primero@ejemplo.com', 'telefono' => '', 'sexo' => 'M', 'rol' => 'profesor'],
                    ['cedula' => '22000002', 'nombre' => 'Segundo', 'correo' => 'segundo@ejemplo.com', 'telefono' => '', 'sexo' => 'F', 'rol' => 'profesor'],
                ]),
            ])
            ->assertStatus(202)
            ->json('data.id');

        // Entre la validación y la confirmación, otra persona toma el correo de la primera fila
        User::factory()->create(['username' => '99999999', 'email' => 'primero@ejemplo.com']);

        comoUsuario($admin)
            ->postJson("/api/v1/importaciones/{$id}/confirmar")
            ->assertStatus(202);

        comoUsuario($admin)
            ->getJson("/api/v1/importaciones/{$id}")
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoImportacion::Completada->value)
            ->assertJsonPath('data.resumen.aplicadas', 1)
            ->assertJsonPath('data.resumen.fallidas', 1);

        expect(User::where('username', '22000001')->exists())->toBeFalse();
        expect(User::where('username', '22000002')->exists())->toBeTrue();

        comoUsuario($admin)
            ->getJson("/api/v1/importaciones/{$id}/filas?estado=fallida")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.estado', EstadoFilaImportacion::Fallida->value);
    });

    test('descartar borra el archivo y solo permite estado validada o fallida', function () {
        Storage::fake('local');
        config()->set('queue.default', 'sync');

        $admin = usuarioCon(Role::Admin);

        $id = comoUsuario($admin)
            ->post('/api/v1/importaciones', [
                'tipo' => TipoImportacion::Personal->value,
                'archivo' => archivoImportacion([
                    ['cedula' => '23000001', 'nombre' => 'Profe', 'correo' => 'profe@ejemplo.com', 'telefono' => '', 'sexo' => 'M', 'rol' => 'profesor'],
                ]),
            ])
            ->assertStatus(202)
            ->json('data.id');

        $ruta = Importacion::findOrFail($id)->archivo;
        Storage::disk('local')->assertExists($ruta);

        comoUsuario($admin)
            ->deleteJson("/api/v1/importaciones/{$id}")
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoImportacion::Descartada->value);

        Storage::disk('local')->assertMissing($ruta);

        // No se puede descartar ni confirmar una descartada
        comoUsuario($admin)->deleteJson("/api/v1/importaciones/{$id}")->assertUnprocessable();
        comoUsuario($admin)->postJson("/api/v1/importaciones/{$id}/confirmar")->assertUnprocessable();
    });

    test('GET /importaciones lista el historial más reciente primero y model:prune borra las antiguas con su archivo', function () {
        Storage::fake('local');
        config()->set('queue.default', 'sync');

        $admin = usuarioCon(Role::Admin);

        Storage::disk('local')->put('importaciones/vieja.xlsx', 'contenido');
        $vieja = Importacion::create([
            'tipo' => TipoImportacion::Personal,
            'estado' => EstadoImportacion::Completada,
            'archivo' => 'importaciones/vieja.xlsx',
            'nombre_original' => 'vieja.xlsx',
            'user_id' => $admin->id,
        ]);
        Importacion::whereKey($vieja->id)->update(['created_at' => now()->subDays(40)]);

        Storage::disk('local')->put('importaciones/reciente.xlsx', 'contenido');
        $reciente = Importacion::create([
            'tipo' => TipoImportacion::Personal,
            'estado' => EstadoImportacion::Completada,
            'archivo' => 'importaciones/reciente.xlsx',
            'nombre_original' => 'reciente.xlsx',
            'user_id' => $admin->id,
        ]);

        comoUsuario($admin)
            ->getJson('/api/v1/importaciones')
            ->assertOk()
            ->assertJsonPath('data.0.id', $reciente->id)
            ->assertJsonPath('data.1.id', $vieja->id);

        Artisan::call('model:prune', ['--model' => [Importacion::class]]);

        expect(Importacion::find($vieja->id))->toBeNull();
        expect(Importacion::find($reciente->id))->not->toBeNull();
        Storage::disk('local')->assertMissing('importaciones/vieja.xlsx');
        Storage::disk('local')->assertExists('importaciones/reciente.xlsx');
    });
});
