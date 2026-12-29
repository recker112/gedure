<?php

use App\Enums\Documentos\AmbitoPlantilla;
use App\Enums\Documentos\EstadoLoteDocumento;
use App\Enums\Documentos\TipoDocumentoOficial;
use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Documentos\ConfiguracionPlantel;
use App\Models\Documentos\DocumentoEmitido;
use App\Models\Documentos\PlantillaDocumento;
use Database\Seeders\DocumentosSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

describe('Documentos · Permisos, catálogos y configuración del plantel', function () {
    test('siembra de forma idempotente la configuración del plantel y los 4 slots de plantillas', function () {
        $this->seed(DocumentosSeeder::class);
        $this->seed(DocumentosSeeder::class);

        expect(ConfiguracionPlantel::count())->toBe(1);
        expect(PlantillaDocumento::count())->toBe(4);

        $slots = PlantillaDocumento::query()->orderBy('id')->get();
        expect($slots->map(fn (PlantillaDocumento $p) => "{$p->tipo->value}:{$p->ambito->value}")->all())->toBe([
            TipoDocumentoOficial::ResumenFinal->value.':'.AmbitoPlantilla::MediaTecnica->value,
            TipoDocumentoOficial::ResumenFinal->value.':'.AmbitoPlantilla::Primaria->value,
            TipoDocumentoOficial::NotasCertificadas->value.':'.AmbitoPlantilla::MediaTecnica->value,
            TipoDocumentoOficial::ConstanciaEstudios->value.':'.AmbitoPlantilla::General->value,
        ]);
    });

    test('sincroniza los 7 permisos de documentos en admin pero no en profesor ni representante', function () {
        $admin = usuarioCon(Role::Admin);
        $profesor = usuarioCon(Role::Profesor);
        $rep = usuarioCon(Role::Representante);

        $permisosDocs = [
            Permission::DocumentosBoletaShow,
            Permission::DocumentosBoletaGenerar,
            Permission::DocumentosBoletaPublicar,
            Permission::DocumentosOficialShow,
            Permission::DocumentosOficialGenerar,
            Permission::DocumentosPlantillaUpdate,
            Permission::DocumentosPlantelUpdate,
        ];

        foreach ($permisosDocs as $permiso) {
            expect($admin->can($permiso->value))->toBeTrue();
            expect($profesor->can($permiso->value))->toBeFalse();
            expect($rep->can($permiso->value))->toBeFalse();
        }
    });

    test('GET /documentos/plantel crea el registro por defecto y responde a quienes tienen permiso de lectura', function () {
        $lector = usuarioCon(Permission::DocumentosBoletaShow);

        $res = comoUsuario($lector)->getJson('/api/v1/documentos/plantel');

        $res->assertOk()
            ->assertJsonPath('status', 200)
            ->assertJsonPath('data.nombre', 'Complejo Educativo Privado APEP «La Candelaria»')
            ->assertJsonPath('data.dependencia', 'Privada')
            ->assertJsonPath('data.tiene_escudo_personalizado', false)
            ->assertJsonPath('data.tiene_escudo', true);

        $sinPermiso = usuarioCon(Role::Profesor);
        comoUsuario($sinPermiso)->getJson('/api/v1/documentos/plantel')->assertForbidden();
    });

    test('PUT /documentos/plantel actualiza los datos institucionales y valida campos', function () {
        $admin = usuarioCon(Permission::DocumentosPlantelUpdate);

        $payload = [
            'nombre' => 'Unidad Educativa Privada A.P.E.P. «La Candelaria»',
            'nombre_corto' => 'U.E.P. La Candelaria',
            'codigo_dea' => 'PD01234567',
            'rif' => 'J-12345678-9',
            'dependencia' => 'Privada subvencionada',
            'entidad_federal' => 'Miranda',
            'municipio' => 'Guaicaipuro',
            'parroquia' => 'Los Teques',
            'ciudad' => 'Los Teques',
            'zona_educativa' => 'CDCE Miranda',
            'direccion' => 'Av. Principal La Candelaria, Sector Centro',
            'telefono' => '0212-5551234',
            'correo' => 'direccion@lacandelaria.edu.ve',
            'director_nombre' => 'Profa. María Elena Rivas',
            'director_cedula' => 'V-11.222.333',
            'coordinador_evaluacion_nombre' => 'Prof. Carlos Mendoza',
            'coordinador_evaluacion_cedula' => 'V-14.555.666',
        ];

        comoUsuario($admin)
            ->putJson('/api/v1/documentos/plantel', $payload)
            ->assertOk()
            ->assertJsonPath('data.codigo_dea', 'PD01234567')
            ->assertJsonPath('data.director_nombre', 'Profa. María Elena Rivas')
            ->assertJsonPath('data.actualizada_por.id', $admin->id);

        comoUsuario($admin)
            ->putJson('/api/v1/documentos/plantel', [
                'nombre' => '',
                'nombre_corto' => '',
                'dependencia' => '',
                'correo' => 'no-es-correo',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nombre', 'nombre_corto', 'dependencia', 'correo']);

        $soloLectura = usuarioCon(Permission::DocumentosBoletaShow);
        comoUsuario($soloLectura)
            ->putJson('/api/v1/documentos/plantel', $payload)
            ->assertForbidden();
    });

    test('permite ver, subir (normalizado a PNG ≤ 600px) y restaurar el escudo del plantel', function () {
        Storage::fake('local');

        $admin = usuarioCon(Permission::DocumentosPlantelUpdate);

        // Escudo por defecto embebido en resources/assets/escudo.png
        $resBase = comoUsuario($admin)->get('/api/v1/documentos/plantel/escudo');
        $resBase->assertOk();
        expect($resBase->headers->get('Content-Type'))->toBe('image/png');

        // Subir una imagen de 900x450 para comprobar el redimensionado proporcional
        $imagen = UploadedFile::fake()->image('escudo-nuevo.jpg', 900, 450);

        comoUsuario($admin)
            ->post('/api/v1/documentos/plantel/escudo', ['escudo' => $imagen], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.tiene_escudo_personalizado', true)
            ->assertJsonPath('data.tiene_escudo', true);

        Storage::disk('local')->assertExists('documentos/plantel/escudo.png');

        $dimensiones = getimagesizefromstring(Storage::disk('local')->get('documentos/plantel/escudo.png'));
        expect($dimensiones[0])->toBe(600);
        expect($dimensiones[1])->toBe(300);
        expect($dimensiones['mime'])->toBe('image/png');

        // Rechaza archivo no imagen
        $invalido = UploadedFile::fake()->create('archivo.txt', 10, 'text/plain');
        comoUsuario($admin)
            ->post('/api/v1/documentos/plantel/escudo', ['escudo' => $invalido], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['escudo']);

        // Restaurar escudo por defecto elimina el archivo personalizado
        comoUsuario($admin)
            ->deleteJson('/api/v1/documentos/plantel/escudo')
            ->assertOk()
            ->assertJsonPath('data.tiene_escudo_personalizado', false)
            ->assertJsonPath('data.tiene_escudo', true);

        Storage::disk('local')->assertMissing('documentos/plantel/escudo.png');
    });

    test('poda documentos emitidos antiguos junto con su archivo privado mediante model:prune', function () {
        Storage::fake('local');
        $actor = usuarioCon(Role::Admin);

        Storage::disk('local')->put('documentos/oficiales/viejo.docx', 'viejo');
        Storage::disk('local')->put('documentos/oficiales/reciente.docx', 'reciente');

        $viejo = DocumentoEmitido::query()->create([
            'tipo' => TipoDocumentoOficial::ConstanciaEstudios,
            'estado' => EstadoLoteDocumento::Completado,
            'archivo' => 'documentos/oficiales/viejo.docx',
            'nombre_descarga' => 'constancia-vieja.docx',
            'emitido_por' => $actor->id,
            'emitido_at' => now()->subDays(120),
        ]);
        $viejo->forceFill(['created_at' => now()->subDays(120)])->saveQuietly();

        $reciente = DocumentoEmitido::query()->create([
            'tipo' => TipoDocumentoOficial::ConstanciaEstudios,
            'estado' => EstadoLoteDocumento::Completado,
            'archivo' => 'documentos/oficiales/reciente.docx',
            'nombre_descarga' => 'constancia-reciente.docx',
            'emitido_por' => $actor->id,
            'emitido_at' => now()->subDays(5),
        ]);

        $this->artisan('model:prune', ['--model' => [DocumentoEmitido::class]])->assertSuccessful();

        expect(DocumentoEmitido::find($viejo->id))->toBeNull();
        expect(DocumentoEmitido::find($reciente->id))->not->toBeNull();
        Storage::disk('local')->assertMissing('documentos/oficiales/viejo.docx');
        Storage::disk('local')->assertExists('documentos/oficiales/reciente.docx');
    });
});
