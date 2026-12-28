<?php

use App\Enums\Comunicacion\CategoriaNoticia;
use App\Enums\Comunicacion\EstadoPublicacion;
use App\Enums\Comunicacion\VisibilidadNoticia;
use App\Enums\Role;
use App\Models\Comunicacion\Noticia;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');
});

test('endpoints públicos solo exponen noticias publica+publicada y revocan imágenes al privatizar o archivar', function () {
    $admin = usuarioCon(Role::Admin);

    $publica = Noticia::create([
        'titulo' => 'Acto de grado 2026',
        'slug' => 'acto-de-grado-2026',
        'categoria' => CategoriaNoticia::Institucional,
        'visibilidad' => VisibilidadNoticia::Publica,
        'estado' => EstadoPublicacion::Publicada,
        'extracto' => 'Felicitaciones a la promoción.',
        'contenido' => 'Contenido público.',
        'destacada' => true,
        'publicada_at' => now()->subDay(),
        'creado_por' => $admin->id,
    ]);
    $privada = Noticia::create([
        'titulo' => 'Reunión interna de representantes',
        'slug' => 'reunion-interna',
        'categoria' => CategoriaNoticia::Aviso,
        'visibilidad' => VisibilidadNoticia::Privada,
        'estado' => EstadoPublicacion::Publicada,
        'extracto' => 'Solo visible en el panel.',
        'contenido' => 'Contenido interno.',
        'publicada_at' => now(),
        'creado_por' => $admin->id,
    ]);
    $borrador = Noticia::create([
        'titulo' => 'Borrador secreto',
        'slug' => 'borrador-secreto',
        'categoria' => CategoriaNoticia::Academico,
        'visibilidad' => VisibilidadNoticia::Publica,
        'estado' => EstadoPublicacion::Borrador,
        'extracto' => 'No publicada.',
        'contenido' => 'Texto.',
        'creado_por' => $admin->id,
    ]);

    $portadaRuta = "comunicacion/noticias/{$publica->id}/portada.jpg";
    $galeriaRuta = "comunicacion/noticias/{$publica->id}/galeria/foto1.jpg";
    Storage::disk('local')->put($portadaRuta, UploadedFile::fake()->image('p.jpg')->getContent());
    Storage::disk('local')->put($galeriaRuta, UploadedFile::fake()->image('g.jpg')->getContent());

    $publica->forceFill(['portada_ruta' => $portadaRuta])->save();
    $img = $publica->imagenes()->create(['ruta' => $galeriaRuta, 'pie' => 'Foto 1', 'orden' => 0]);

    // Sin autenticación
    $lista = $this->getJson('/api/v1/publico/noticias')->assertOk();
    expect(collect($lista->json('data'))->pluck('slug')->all())->toBe(['acto-de-grado-2026']);

    $detalle = $this->getJson('/api/v1/publico/noticias/acto-de-grado-2026')->assertOk();
    expect($detalle->json('data.imagenes'))->toHaveCount(1)
        ->and($detalle->json('data.portada_url'))->toContain('/api/v1/publico/noticias/acto-de-grado-2026/portada');

    $this->get('/api/v1/publico/noticias/acto-de-grado-2026/portada')
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');
    $this->get("/api/v1/publico/noticias/acto-de-grado-2026/imagenes/{$img->id}")->assertOk();

    // Privada y borrador -> 404 en público
    $this->getJson("/api/v1/publico/noticias/{$privada->slug}")->assertNotFound();
    $this->getJson("/api/v1/publico/noticias/{$borrador->slug}")->assertNotFound();

    // Al cambiar a privada, la URL pública de imagen queda revocada de inmediato
    $publica->forceFill(['visibilidad' => VisibilidadNoticia::Privada])->save();
    $this->getJson('/api/v1/publico/noticias/acto-de-grado-2026')->assertNotFound();
    $this->get('/api/v1/publico/noticias/acto-de-grado-2026/portada')->assertNotFound();
    $this->get("/api/v1/publico/noticias/acto-de-grado-2026/imagenes/{$img->id}")->assertNotFound();

    // Cartelera interna: representante autenticado ve públicas + privadas publicadas, nunca borradores
    $rep = usuarioCon(Role::Representante);
    conToken(tokenDefinitivo($rep));

    $cartelera = $this->getJson('/api/v1/comunicacion/cartelera/noticias')->assertOk();
    expect(collect($cartelera->json('data'))->pluck('slug')->all())->toBe(['acto-de-grado-2026', 'reunion-interna']);

    $this->get('/api/v1/comunicacion/cartelera/noticias/acto-de-grado-2026/portada')->assertOk();
    $this->get("/api/v1/comunicacion/cartelera/noticias/acto-de-grado-2026/imagenes/{$img->id}")->assertOk();
    $this->getJson('/api/v1/comunicacion/cartelera/noticias/borrador-secreto')->assertNotFound();

    // Al archivar desaparece también de la cartelera
    $publica->forceFill(['estado' => EstadoPublicacion::Archivada])->save();
    $this->getJson('/api/v1/comunicacion/cartelera/noticias/acto-de-grado-2026')->assertNotFound();
    $this->get('/api/v1/comunicacion/cartelera/noticias/acto-de-grado-2026/portada')->assertNotFound();
});
