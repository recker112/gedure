<?php

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoMateriaPendiente;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Academico\NivelEducativo;
use App\Enums\Documentos\EstadoBoleta;
use App\Enums\Documentos\EstadoLoteDocumento;
use App\Enums\Notas\NotaLiteral;
use App\Enums\Notas\OrigenNota;
use App\Enums\Permission;
use App\Enums\QueueName;
use App\Enums\Role;
use App\Jobs\Documentos\GenerarBoletasSeccion;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\MateriaPendiente;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Documentos\Boleta;
use App\Models\Notas\CalificacionFinalPrimaria;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Services\Documentos\GeneradorBoletaPdf;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

/**
 * Crea un escenario académico listo para emitir boletas PDF.
 *
 * @return array{
 *     periodo: PeriodoEscolar,
 *     lapsos: array<int, Lapso>,
 *     plan: PlanEstudio,
 *     grado: Grado,
 *     seccion: Seccion,
 *     materias: list<Materia>,
 *     inscripciones: list<Inscripcion>,
 *     docenteGuia: User
 * }
 */
function crearEscenarioBoletas(EscalaEvaluacion $escala = EscalaEvaluacion::Numerica, int $numEstudiantes = 2): array
{
    $docenteGuia = usuarioCon(Role::Profesor, Permission::DocumentosBoletaShow);

    $periodo = PeriodoEscolar::query()->create([
        'nombre' => '2025-2026',
        'fecha_inicio' => '2025-09-15',
        'fecha_fin' => '2026-07-15',
        'estado' => EstadoPeriodo::Activo,
        'abierto_at' => now(),
    ]);

    $fechasLapso = [
        1 => ['2025-09-15', '2025-12-15'],
        2 => ['2026-01-10', '2026-03-31'],
        3 => ['2026-04-06', '2026-07-10'],
    ];

    $lapsos = [];
    foreach ([1, 2, 3] as $num) {
        $lapsos[$num] = Lapso::query()->create([
            'periodo_escolar_id' => $periodo->id,
            'numero' => $num,
            'nombre' => "{$num}.º Lapso",
            'fecha_inicio' => $fechasLapso[$num][0],
            'fecha_fin' => $fechasLapso[$num][1],
            'estado' => $num === 1 ? EstadoLapso::Cerrado : ($num === 2 ? EstadoLapso::Activo : EstadoLapso::Pendiente),
            'carga_abierta' => $num === 2,
        ]);
    }

    $plan = PlanEstudio::query()->create([
        'nombre' => $escala === EscalaEvaluacion::Numerica ? 'Telemática' : 'Educación Primaria',
        'codigo_ministerio' => $escala === EscalaEvaluacion::Numerica ? '31019' : '11001',
        'nivel' => $escala === EscalaEvaluacion::Numerica ? NivelEducativo::MediaTecnica : NivelEducativo::Primaria,
        'escala' => $escala,
        'activo' => true,
    ]);

    $grado = Grado::query()->create([
        'plan_estudio_id' => $plan->id,
        'nombre' => $escala === EscalaEvaluacion::Numerica ? '3.er Año' : '4.º Grado',
        'nombre_corto' => $escala === EscalaEvaluacion::Numerica ? '3.º' : '4.º',
        'orden' => 3,
    ]);

    $mat1 = Materia::query()->create([
        'codigo' => 'MAT-'.uniqid(),
        'nombre' => 'Matemática',
        'nombre_corto' => 'MAT',
        'es_pasantia' => false,
        'activa' => true,
    ]);
    $mat2 = Materia::query()->create([
        'codigo' => 'CAS-'.uniqid(),
        'nombre' => 'Castellano',
        'nombre_corto' => 'CAS',
        'es_pasantia' => false,
        'activa' => true,
    ]);

    PensumMateria::query()->create(['grado_id' => $grado->id, 'materia_id' => $mat1->id, 'orden' => 1]);
    PensumMateria::query()->create(['grado_id' => $grado->id, 'materia_id' => $mat2->id, 'orden' => 2]);

    $seccion = Seccion::query()->create([
        'periodo_escolar_id' => $periodo->id,
        'grado_id' => $grado->id,
        'letra' => 'A',
        'docente_guia_id' => $docenteGuia->id,
    ]);

    $inscripciones = [];
    for ($i = 1; $i <= $numEstudiantes; $i++) {
        $est = Estudiante::factory()->create([
            'nombres' => "Estudiante {$i}",
            'apellidos' => "Apellido {$i}",
        ]);
        $inscripciones[] = Inscripcion::query()->create([
            'periodo_escolar_id' => $periodo->id,
            'seccion_id' => $seccion->id,
            'estudiante_id' => $est->id,
            'numero_lista' => $i,
            'estado' => EstadoInscripcion::Activa,
            'fecha_inscripcion' => '2025-09-15',
            'inscrito_por' => $docenteGuia->id,
        ]);
    }

    return [
        'periodo' => $periodo,
        'lapsos' => $lapsos,
        'plan' => $plan,
        'grado' => $grado,
        'seccion' => $seccion,
        'materias' => [$mat1, $mat2],
        'inscripciones' => $inscripciones,
        'docenteGuia' => $docenteGuia,
    ];
}

describe('Documentos · Boletas PDF acumulativas', function () {
    test('genera una boleta acumulativa de Media Técnica (L1 → L2 → L3 con revisión y pendiente) y detecta desactualización', function () {
        Storage::fake('local');
        $admin = usuarioCon(Role::Admin);
        $esc = crearEscenarioBoletas(EscalaEvaluacion::Numerica, 1);
        $insc = $esc['inscripciones'][0];
        [$mat1, $mat2] = $esc['materias'];

        // Cargar L1 y L2
        $notaL1 = NotaLapso::query()->create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $mat1->id,
            'lapso_id' => $esc['lapsos'][1]->id,
            'nota_numerica' => 15,
            'origen' => OrigenNota::Directa,
            'cargada_por' => $admin->id,
        ]);
        NotaLapso::query()->create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $mat2->id,
            'lapso_id' => $esc['lapsos'][1]->id,
            'nota_numerica' => 8,
            'origen' => OrigenNota::Directa,
            'cargada_por' => $admin->id,
        ]);

        // Resumen inicial antes de generar
        comoUsuario($admin)
            ->getJson("/api/v1/documentos/boletas/secciones/{$esc['seccion']->id}")
            ->assertOk()
            ->assertJsonPath('data.lapso_sugerido', 1)
            ->assertJsonPath('data.resumen.total_estudiantes', 1)
            ->assertJsonPath('data.resumen.generadas', 0);

        // Generar boleta hasta L1
        $resGen = comoUsuario($admin)
            ->postJson("/api/v1/documentos/boletas/inscripciones/{$insc->id}", [
                'lapso_hasta' => 1,
                'observacion' => 'Buen desempeño inicial.',
            ])
            ->assertOk()
            ->assertJsonPath('data.lapso_hasta', 1)
            ->assertJsonPath('data.estado', EstadoBoleta::Borrador->value)
            ->assertJsonPath('data.desactualizada', false);

        $boletaId = $resGen->json('data.id');
        $boleta = Boleta::findOrFail($boletaId);
        Storage::disk('local')->assertExists($boleta->archivo);
        expect(substr((string) Storage::disk('local')->get($boleta->archivo), 0, 5))->toBe('%PDF-');

        // Cargar nota de L2 NO marca como desactualizada una boleta generada hasta L1
        NotaLapso::query()->create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $mat1->id,
            'lapso_id' => $esc['lapsos'][2]->id,
            'nota_numerica' => 16,
            'origen' => OrigenNota::Directa,
            'cargada_por' => $admin->id,
        ]);

        comoUsuario($admin)
            ->getJson("/api/v1/documentos/boletas/secciones/{$esc['seccion']->id}")
            ->assertOk()
            ->assertJsonPath('data.resumen.desactualizadas', 0);

        // Corregir nota de L1 SÍ marca desactualizada
        $notaL1->update(['nota_numerica' => 18]);

        comoUsuario($admin)
            ->getJson("/api/v1/documentos/boletas/secciones/{$esc['seccion']->id}")
            ->assertOk()
            ->assertJsonPath('data.resumen.desactualizadas', 1)
            ->assertJsonPath('data.estudiantes.0.boleta.desactualizada', true);

        // Publicar la boleta y actualizarla hasta L3 con revisión y materia pendiente
        comoUsuario($admin)
            ->postJson("/api/v1/documentos/boletas/{$boletaId}/publicar")
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoBoleta::Publicada->value);

        NotaLapso::query()->create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $mat1->id,
            'lapso_id' => $esc['lapsos'][3]->id,
            'nota_numerica' => 17,
            'origen' => OrigenNota::Directa,
            'cargada_por' => $admin->id,
        ]);
        NotaLapso::query()->create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $mat2->id,
            'lapso_id' => $esc['lapsos'][2]->id,
            'nota_numerica' => 7,
            'origen' => OrigenNota::Directa,
            'cargada_por' => $admin->id,
        ]);
        NotaLapso::query()->create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $mat2->id,
            'lapso_id' => $esc['lapsos'][3]->id,
            'nota_numerica' => 8,
            'origen' => OrigenNota::Directa,
            'cargada_por' => $admin->id,
        ]);
        RevisionFinal::query()->create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $mat2->id,
            'forma' => 1,
            'nota_numerica' => 12,
            'registrada_por' => $admin->id,
        ]);
        MateriaPendiente::query()->create([
            'inscripcion_id' => $insc->id,
            'estudiante_id' => $insc->estudiante_id,
            'materia_id' => $mat1->id,
            'grado_origen_id' => $esc['grado']->id,
            'estado' => EstadoMateriaPendiente::Pendiente,
        ]);

        // Regenerar hasta L3 conserva `publicada` y mantiene un solo registro de boleta
        comoUsuario($admin)
            ->postJson("/api/v1/documentos/boletas/inscripciones/{$insc->id}", ['lapso_hasta' => 3])
            ->assertOk()
            ->assertJsonPath('data.id', $boletaId)
            ->assertJsonPath('data.lapso_hasta', 3)
            ->assertJsonPath('data.estado', EstadoBoleta::Publicada->value)
            ->assertJsonPath('data.desactualizada', false);

        expect(Boleta::count())->toBe(1);

        // Descargar PDF (adjunto e inline)
        $resDownload = comoUsuario($admin)->get("/api/v1/documentos/boletas/{$boletaId}/descargar");
        $resDownload->assertOk();
        expect($resDownload->headers->get('Content-Type'))->toBe('application/pdf');

        $resInline = comoUsuario($admin)->get("/api/v1/documentos/boletas/{$boletaId}/descargar?inline=1");
        $resInline->assertOk();
        expect($resInline->headers->get('Content-Disposition'))->toContain('inline;');
    });

    test('genera boleta acumulativa de Primaria en escala literal (A–E) con apreciación final anual', function () {
        Storage::fake('local');
        $admin = usuarioCon(Role::Admin);
        $esc = crearEscenarioBoletas(EscalaEvaluacion::Literal, 1);
        $insc = $esc['inscripciones'][0];
        [$mat1] = $esc['materias'];

        NotaLapso::query()->create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $mat1->id,
            'lapso_id' => $esc['lapsos'][1]->id,
            'nota_literal' => NotaLiteral::A,
            'descripcion' => 'Excelente dominio de la lectura y escritura.',
            'origen' => OrigenNota::Directa,
            'cargada_por' => $admin->id,
        ]);

        $final = CalificacionFinalPrimaria::query()->create([
            'inscripcion_id' => $insc->id,
            'nota_literal' => NotaLiteral::A,
            'apreciacion_final' => 'Consolidó todos los indicadores del grado con excelencia.',
            'confirmada_por' => $admin->id,
            'confirmada_at' => now(),
        ]);

        $res = comoUsuario($admin)
            ->postJson("/api/v1/documentos/boletas/inscripciones/{$insc->id}", ['lapso_hasta' => 3])
            ->assertOk()
            ->assertJsonPath('data.lapso_hasta', 3)
            ->assertJsonPath('data.desactualizada', false);

        $boleta = Boleta::findOrFail($res->json('data.id'));
        expect(substr((string) Storage::disk('local')->get($boleta->archivo), 0, 5))->toBe('%PDF-');

        // Cambiar apreciación final marca desactualizada
        $final->update(['nota_literal' => NotaLiteral::B]);

        comoUsuario($admin)
            ->getJson("/api/v1/documentos/boletas/secciones/{$esc['seccion']->id}")
            ->assertOk()
            ->assertJsonPath('data.resumen.desactualizadas', 1);
    });

    test('encola lotes por sección y por periodo en la cola default, bloquea duplicados (409) y genera todas las boletas', function () {
        Storage::fake('local');
        Queue::fake();

        $soloGenerar = usuarioCon(Permission::DocumentosBoletaGenerar);
        $admin = usuarioCon(Role::Admin);
        $esc = crearEscenarioBoletas(EscalaEvaluacion::Numerica, 2);

        // Sin `documentos.boleta.publicar` no puede pedir publicar_al_terminar
        comoUsuario($soloGenerar)
            ->postJson("/api/v1/documentos/boletas/secciones/{$esc['seccion']->id}/lotes", [
                'lapso_hasta' => 1,
                'publicar_al_terminar' => true,
            ])
            ->assertForbidden();

        // Admin encola lote por sección
        $resLote = comoUsuario($admin)
            ->postJson("/api/v1/documentos/boletas/secciones/{$esc['seccion']->id}/lotes", [
                'lapso_hasta' => 2,
                'publicar_al_terminar' => true,
            ])
            ->assertStatus(202)
            ->assertJsonPath('data.estado', EstadoLoteDocumento::Pendiente->value)
            ->assertJsonPath('data.total', 2);

        $loteId = $resLote->json('data.id');
        Queue::assertPushedOn(QueueName::Default->value, GenerarBoletasSeccion::class, fn ($j) => $j->loteId === $loteId);

        // Segundo lote simultáneo en la misma sección -> 409
        comoUsuario($admin)
            ->postJson("/api/v1/documentos/boletas/secciones/{$esc['seccion']->id}/lotes", ['lapso_hasta' => 2])
            ->assertStatus(409);

        // Lote por periodo omite la sección que ya tiene lote en curso
        $seccionB = Seccion::query()->create([
            'periodo_escolar_id' => $esc['periodo']->id,
            'grado_id' => $esc['grado']->id,
            'letra' => 'B',
        ]);
        $estB = Estudiante::factory()->create();
        Inscripcion::query()->create([
            'periodo_escolar_id' => $esc['periodo']->id,
            'seccion_id' => $seccionB->id,
            'estudiante_id' => $estB->id,
            'numero_lista' => 1,
            'estado' => EstadoInscripcion::Activa,
            'fecha_inscripcion' => '2025-09-15',
            'inscrito_por' => $admin->id,
        ]);

        comoUsuario($admin)
            ->postJson("/api/v1/documentos/boletas/periodos/{$esc['periodo']->id}/lotes", ['lapso_hasta' => 2])
            ->assertStatus(202)
            ->assertJsonPath('data.creados', 1)
            ->assertJsonPath('data.omitidos', 1);

        // Ejecutar el job de la sección A
        (new GenerarBoletasSeccion($loteId))->handle(app(GeneradorBoletaPdf::class));

        comoUsuario($admin)
            ->getJson("/api/v1/documentos/boletas/lotes/{$loteId}")
            ->assertOk()
            ->assertJsonPath('data.estado', EstadoLoteDocumento::Completado->value)
            ->assertJsonPath('data.procesadas', 2)
            ->assertJsonPath('data.fallidas', 0);

        expect(Boleta::where('seccion_id', $esc['seccion']->id)->where('estado', EstadoBoleta::Publicada)->count())->toBe(2);

        // Descargar ZIP de la sección empaqueta los 2 PDFs sin renderizar
        $resZip = comoUsuario($admin)->get("/api/v1/documentos/boletas/secciones/{$esc['seccion']->id}/zip");
        $resZip->assertOk();
        expect($resZip->headers->get('Content-Type'))->toBe('application/zip');

        // Sección B sin boletas generadas todavía -> 422 en ZIP
        comoUsuario($admin)
            ->getJson("/api/v1/documentos/boletas/secciones/{$seccionB->id}/zip")
            ->assertUnprocessable();
    });

    test('permite publicar y despublicar por sección y por periodo y aplica BoletaPolicy a docentes guía', function () {
        Storage::fake('local');
        $admin = usuarioCon(Role::Admin);
        $esc = crearEscenarioBoletas(EscalaEvaluacion::Numerica, 2);

        foreach ($esc['inscripciones'] as $insc) {
            app(GeneradorBoletaPdf::class)->generar($insc, 1, $admin);
        }

        // Publicar y despublicar por sección
        comoUsuario($admin)
            ->postJson("/api/v1/documentos/boletas/secciones/{$esc['seccion']->id}/publicar")
            ->assertOk()
            ->assertJsonPath('data.actualizadas', 2);

        comoUsuario($admin)
            ->postJson("/api/v1/documentos/boletas/secciones/{$esc['seccion']->id}/despublicar")
            ->assertOk()
            ->assertJsonPath('data.actualizadas', 2);

        // Publicar y despublicar por periodo
        comoUsuario($admin)
            ->postJson("/api/v1/documentos/boletas/periodos/{$esc['periodo']->id}/publicar")
            ->assertOk()
            ->assertJsonPath('data.actualizadas', 2);

        comoUsuario($admin)
            ->postJson("/api/v1/documentos/boletas/periodos/{$esc['periodo']->id}/despublicar")
            ->assertOk()
            ->assertJsonPath('data.actualizadas', 2);

        // BoletaPolicy: docente guía con documentos.boleta.show ve su sección pero NO otra
        $otraSeccion = Seccion::query()->create([
            'periodo_escolar_id' => $esc['periodo']->id,
            'grado_id' => $esc['grado']->id,
            'letra' => 'Z',
        ]);

        comoUsuario($esc['docenteGuia'])
            ->getJson("/api/v1/documentos/boletas/secciones/{$esc['seccion']->id}")
            ->assertOk();

        comoUsuario($esc['docenteGuia'])
            ->getJson("/api/v1/documentos/boletas/secciones/{$otraSeccion->id}")
            ->assertForbidden();

        // Profesor sin documentos.boleta.show -> 403
        $otroProf = usuarioCon(Role::Profesor);
        comoUsuario($otroProf)
            ->getJson("/api/v1/documentos/boletas/secciones/{$esc['seccion']->id}")
            ->assertForbidden();
    });
});
