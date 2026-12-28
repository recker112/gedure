<?php

use App\Enums\Comunicacion\CategoriaNoticia;
use App\Enums\Comunicacion\EstadoPublicacion;
use App\Enums\Comunicacion\VisibilidadNoticia;
use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Comunicacion\Noticia;
use App\Models\Comunicacion\NoticiaImagen;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');
});

test('rechaza con 403 a usuarios sin permisos de comunicacion.noticia.*', function () {
    $rep = usuarioCon(Role::Representante);
    conToken(tokenDefinitivo($rep));

    $this->getJson('/api/v1/comunicacion/noticias')->assertForbidden();
    $this->postJson('/api/v1/comunicacion/noticias', [
        'titulo' => 'Demo',
        'categoria' => CategoriaNoticia::Institucional->value,
        'visibilidad' => VisibilidadNoticia::Publica->value,
        'extracto' => 'Resumen',
        'contenido' => 'Contenido',
    ])->assertForbidden();
});

test('CRUD completo, slugs únicos incluyendo eliminadas y bloqueo de slug tras publicar', function () {
    $admin = usuarioCon(Role::Admin);
    conToken(tokenDefinitivo($admin));

    $r1 = $this->postJson('/api/v1/comunicacion/noticias', [
        'titulo' => 'Inicio del año escolar',
        'categoria' => CategoriaNoticia::Institucional->value,
        'visibilidad' => VisibilidadNoticia::Publica->value,
        'extracto' => 'Bienvenidos al periodo escolar.',
        'contenido' => '## Bienvenida\n\nTexto **en negrita**.',
        'destacada' => true,
    ])->assertCreated();

    $id1 = $r1->json('data.id');
    expect($r1->json('data.estado'))->toBe(EstadoPublicacion::Borrador->value)
        ->and($r1->json('data.slug'))->toBe('inicio-del-ano-escolar')
        ->and($r1->json('data.destacada'))->toBeTrue();

    // Baja lógica: el slug sigue reservado
    $this->deleteJson("/api/v1/comunicacion/noticias/{$id1}")->assertOk();

    $r2 = $this->postJson('/api/v1/comunicacion/noticias', [
        'titulo' => 'Inicio del año escolar',
        'categoria' => CategoriaNoticia::Academico->value,
        'visibilidad' => VisibilidadNoticia::Privada->value,
        'extracto' => 'Segunda nota.',
        'contenido' => 'Cuerpo.',
    ])->assertCreated();

    $id2 = $r2->json('data.id');
    expect($r2->json('data.slug'))->toBe('inicio-del-ano-escolar-2');

    // En borrador se permite editar slug
    $this->putJson("/api/v1/comunicacion/noticias/{$id2}", [
        'slug' => 'slug-editado',
    ])->assertOk()->assertJsonPath('data.slug', 'slug-editado');

    // Publicar fija publicada_at y bloquea cambiar slug
    $pub = $this->postJson("/api/v1/comunicacion/noticias/{$id2}/publicar")
        ->assertOk()
        ->assertJsonPath('data.estado', EstadoPublicacion::Publicada->value);
    expect($pub->json('data.publicada_at'))->not->toBeNull();

    $this->putJson("/api/v1/comunicacion/noticias/{$id2}", [
        'slug' => 'otro-slug',
    ])->assertUnprocessable()->assertJsonValidationErrors(['slug']);

    // Archivar
    $this->postJson("/api/v1/comunicacion/noticias/{$id2}/archivar")
        ->assertOk()
        ->assertJsonPath('data.estado', EstadoPublicacion::Archivada->value);

    // Listado filtrado
    $lista = $this->getJson('/api/v1/comunicacion/noticias?estado=archivada&visibilidad=privada&search=segunda')
        ->assertOk();
    expect($lista->json('data'))->toHaveCount(1)
        ->and($lista->json('meta.total'))->toBe(1)
        ->and($lista->json('meta.from'))->toBe(1)
        ->and($lista->json('meta.to'))->toBe(1);
});

test('portada y galería privada: reemplazo, tope de 8, reordenar, archivo inválido y 404 ajena', function () {
    $user = User::factory()->create();
    $user->givePermissionTo([
        Permission::ComunicacionNoticiaShow,
        Permission::ComunicacionNoticiaCreate,
        Permission::ComunicacionNoticiaUpdate,
    ]);
    conToken(tokenDefinitivo($user));

    $n1 = Noticia::create([
        'titulo' => 'Feria científica',
        'slug' => 'feria-cientifica',
        'categoria' => CategoriaNoticia::Academico,
        'visibilidad' => VisibilidadNoticia::Publica,
        'estado' => EstadoPublicacion::Borrador,
        'extracto' => 'Resumen',
        'contenido' => 'Contenido',
        'creado_por' => $user->id,
    ]);
    $n2 = Noticia::create([
        'titulo' => 'Otra noticia',
        'slug' => 'otra-noticia',
        'categoria' => CategoriaNoticia::Aviso,
        'visibilidad' => VisibilidadNoticia::Privada,
        'estado' => EstadoPublicacion::Borrador,
        'extracto' => 'Resumen',
        'contenido' => 'Contenido',
        'creado_por' => $user->id,
    ]);

    // Subir y reemplazar portada
    $this->postJson("/api/v1/comunicacion/noticias/{$n1->id}/portada", [
        'imagen' => UploadedFile::fake()->image('portada1.jpg', 400, 300),
    ])->assertOk()->assertJsonPath('data.tiene_portada', true);
    $primeraRuta = $n1->fresh()->portada_ruta;
    Storage::disk('local')->assertExists($primeraRuta);

    $this->postJson("/api/v1/comunicacion/noticias/{$n1->id}/portada", [
        'imagen' => UploadedFile::fake()->image('portada2.png', 400, 300),
    ])->assertOk();
    Storage::disk('local')->assertMissing($primeraRuta);
    $segundaRuta = $n1->fresh()->portada_ruta;
    Storage::disk('local')->assertExists($segundaRuta);

    // Servir portada con nosniff
    $this->get("/api/v1/comunicacion/noticias/{$n1->id}/portada")
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    // Archivo no imagen rechazado
    $this->postJson("/api/v1/comunicacion/noticias/{$n1->id}/imagenes", [
        'imagen' => UploadedFile::fake()->create('doc.pdf', 100, 'application/pdf'),
    ])->assertUnprocessable()->assertJsonValidationErrors(['imagen']);

    // Subir 8 imágenes válidas
    $ids = [];
    for ($i = 1; $i <= 8; $i++) {
        $resp = $this->postJson("/api/v1/comunicacion/noticias/{$n1->id}/imagenes", [
            'imagen' => UploadedFile::fake()->image("img{$i}.jpg", 200, 200),
            'pie' => "Pie {$i}",
        ])->assertCreated();
        $ids[] = $resp->json('data.id');
    }

    // La 9.ª falla con 422
    $this->postJson("/api/v1/comunicacion/noticias/{$n1->id}/imagenes", [
        'imagen' => UploadedFile::fake()->image('img9.jpg', 200, 200),
    ])->assertUnprocessable()->assertJsonValidationErrors(['imagen']);

    // Imagen de otra noticia -> 404
    $imgOtra = NoticiaImagen::findOrFail($ids[0]);
    $this->getJson("/api/v1/comunicacion/noticias/{$n2->id}/imagenes/{$imgOtra->id}")->assertNotFound();
    $this->deleteJson("/api/v1/comunicacion/noticias/{$n2->id}/imagenes/{$imgOtra->id}")->assertNotFound();

    // Reordenar y editar pie
    $this->patchJson("/api/v1/comunicacion/noticias/{$n1->id}/imagenes/orden", [
        'imagenes' => [
            ['id' => $ids[1], 'orden' => 0, 'pie' => 'Primera ahora'],
            ['id' => $ids[0], 'orden' => 1, 'pie' => 'Segunda ahora'],
        ],
    ])->assertOk();

    expect(NoticiaImagen::findOrFail($ids[1])->orden)->toBe(0)
        ->and(NoticiaImagen::findOrFail($ids[1])->pie)->toBe('Primera ahora');

    // Eliminar imagen y portada
    $rutaImg = $imgOtra->ruta;
    $this->deleteJson("/api/v1/comunicacion/noticias/{$n1->id}/imagenes/{$ids[0]}")->assertOk();
    Storage::disk('local')->assertMissing($rutaImg);

    $this->deleteJson("/api/v1/comunicacion/noticias/{$n1->id}/portada")->assertOk();
    Storage::disk('local')->assertMissing($segundaRuta);
});
