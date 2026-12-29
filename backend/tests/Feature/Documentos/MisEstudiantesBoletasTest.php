<?php

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Academico\NivelEducativo;
use App\Enums\Documentos\EstadoBoleta;
use App\Enums\Notas\NotaLiteral;
use App\Enums\Notas\OrigenNota;
use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Notas\CalificacionFinalPrimaria;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Models\Usuarios\Estudiante;
use App\Services\Documentos\BoletaService;
use App\Services\Documentos\GeneradorBoletaPdf;
use Illuminate\Support\Facades\Storage;

describe('Mis estudiantes · Boletas publicadas y sincronización de notas', function () {
    test('sincroniza /mis-estudiantes/{id}/notas y /boletas con lapso_hasta de la boleta publicada y bloquea borradores/ajenos con 404', function () {
        Storage::fake('local');

        $admin = usuarioCon(Role::Admin);
        $rep = usuarioCon(Role::Representante);
        $otroRep = usuarioCon(Role::Representante);

        $periodo = PeriodoEscolar::query()->create([
            'nombre' => '2025-2026',
            'fecha_inicio' => '2025-09-15',
            'fecha_fin' => '2026-07-15',
            'estado' => EstadoPeriodo::Activo,
            'abierto_at' => now(),
        ]);

        $lapsos = [];
        foreach ([1 => ['2025-09-15', '2025-12-15'], 2 => ['2026-01-10', '2026-03-31'], 3 => ['2026-04-06', '2026-07-10']] as $n => [$ini, $fin]) {
            $lapsos[$n] = Lapso::query()->create([
                'periodo_escolar_id' => $periodo->id,
                'numero' => $n,
                'nombre' => "{$n}.º Lapso",
                'fecha_inicio' => $ini,
                'fecha_fin' => $fin,
                'estado' => EstadoLapso::Cerrado,
                'carga_abierta' => false,
            ]);
        }

        $plan = PlanEstudio::query()->create([
            'nombre' => 'Telemática',
            'codigo_ministerio' => '31019',
            'nivel' => NivelEducativo::MediaTecnica,
            'escala' => EscalaEvaluacion::Numerica,
            'activo' => true,
        ]);
        $grado = Grado::query()->create([
            'plan_estudio_id' => $plan->id,
            'nombre' => '3.er Año',
            'nombre_corto' => '3.º',
            'orden' => 3,
        ]);
        $mat = Materia::query()->create([
            'codigo' => 'MAT-MIS',
            'nombre' => 'Matemática',
            'nombre_corto' => 'MAT',
            'es_pasantia' => false,
            'activa' => true,
        ]);
        PensumMateria::query()->create(['grado_id' => $grado->id, 'materia_id' => $mat->id, 'orden' => 1]);

        $seccion = Seccion::query()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado->id,
            'letra' => 'A',
        ]);

        $est = Estudiante::factory()->create(['nombres' => 'Sofía', 'apellidos' => 'Mendoza']);
        $est->representantes()->attach($rep->id, [
            'parentesco' => Parentesco::Madre->value,
            'principal' => true,
        ]);

        $insc = Inscripcion::query()->create([
            'periodo_escolar_id' => $periodo->id,
            'seccion_id' => $seccion->id,
            'estudiante_id' => $est->id,
            'numero_lista' => 1,
            'estado' => EstadoInscripcion::Activa,
            'fecha_inscripcion' => '2025-09-15',
            'inscrito_por' => $admin->id,
        ]);

        // Cargar L1=8, L2=8, L3=9 + Revisión F1=13
        foreach ([1 => 8, 2 => 8, 3 => 9] as $n => $valor) {
            NotaLapso::query()->create([
                'inscripcion_id' => $insc->id,
                'materia_id' => $mat->id,
                'lapso_id' => $lapsos[$n]->id,
                'nota_numerica' => $valor,
                'origen' => OrigenNota::Directa,
                'cargada_por' => $admin->id,
            ]);
        }
        RevisionFinal::query()->create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $mat->id,
            'forma' => 1,
            'nota_numerica' => 13,
            'registrada_por' => $admin->id,
        ]);

        // 1. Sin boleta publicada: notas ocultas y boletas vacías
        comoUsuario($rep)
            ->getJson("/api/v1/mis-estudiantes/{$est->id}/boletas")
            ->assertOk()
            ->assertJsonCount(0, 'data');

        comoUsuario($rep)
            ->getJson("/api/v1/mis-estudiantes/{$est->id}/notas")
            ->assertOk()
            ->assertJsonPath('data.boleta_publicada', null)
            ->assertJsonCount(0, 'data.materias');

        // 2. Generar boleta en BORRADOR: sigue oculta (404 al intentar descargar)
        $generador = app(GeneradorBoletaPdf::class);
        $boleta = $generador->generar($insc, 1, $admin);
        expect($boleta->estado)->toBe(EstadoBoleta::Borrador);

        comoUsuario($rep)
            ->getJson("/api/v1/mis-estudiantes/{$est->id}/boletas/{$boleta->id}/descargar")
            ->assertNotFound();

        comoUsuario($rep)
            ->getJson("/api/v1/mis-estudiantes/{$est->id}/notas")
            ->assertOk()
            ->assertJsonPath('data.boleta_publicada', null)
            ->assertJsonCount(0, 'data.materias');

        // 3. Publicar boleta hasta L1: solo se ve L1; L2, L3, revisión y definitiva son null
        app(BoletaService::class)->publicarBoleta($admin, $boleta);

        comoUsuario($rep)
            ->getJson("/api/v1/mis-estudiantes/{$est->id}/boletas")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $boleta->id)
            ->assertJsonPath('data.0.lapso_hasta', 1)
            ->assertJsonPath('data.0.descargable', true);

        $resPdf = comoUsuario($rep)->get("/api/v1/mis-estudiantes/{$est->id}/boletas/{$boleta->id}/descargar");
        $resPdf->assertOk();
        expect($resPdf->headers->get('Content-Type'))->toBe('application/pdf');

        comoUsuario($rep)
            ->getJson("/api/v1/mis-estudiantes/{$est->id}/notas")
            ->assertOk()
            ->assertJsonPath('data.boleta_publicada.lapso_hasta', 1)
            ->assertJsonPath('data.materias.0.lapsos.1', 8)
            ->assertJsonPath('data.materias.0.lapsos.2', null)
            ->assertJsonPath('data.materias.0.lapsos.3', null)
            ->assertJsonPath('data.materias.0.revision_1', null)
            ->assertJsonPath('data.materias.0.definitiva', null);

        // 4. Actualizar boleta a L2: ahora se ven L1 y L2, pero no L3 ni revisión
        $generador->generar($insc, 2, $admin);

        comoUsuario($rep)
            ->getJson("/api/v1/mis-estudiantes/{$est->id}/notas")
            ->assertOk()
            ->assertJsonPath('data.boleta_publicada.lapso_hasta', 2)
            ->assertJsonPath('data.materias.0.lapsos.1', 8)
            ->assertJsonPath('data.materias.0.lapsos.2', 8)
            ->assertJsonPath('data.materias.0.lapsos.3', null)
            ->assertJsonPath('data.materias.0.definitiva', null);

        // 5. Actualizar boleta a L3: se ven los 3 lapsos, promedio, revisión y definitiva
        $generador->generar($insc, 3, $admin);

        comoUsuario($rep)
            ->getJson("/api/v1/mis-estudiantes/{$est->id}/notas")
            ->assertOk()
            ->assertJsonPath('data.boleta_publicada.lapso_hasta', 3)
            ->assertJsonPath('data.materias.0.lapsos.3', 9)
            ->assertJsonPath('data.materias.0.promedio_final', 8)
            ->assertJsonPath('data.materias.0.revision_1', 13)
            ->assertJsonPath('data.materias.0.definitiva', 13)
            ->assertJsonPath('data.materias.0.aprobada', true);

        // 6. Representante ajeno recibe 404 (nunca 403)
        comoUsuario($otroRep)->getJson("/api/v1/mis-estudiantes/{$est->id}/boletas")->assertNotFound();
        comoUsuario($otroRep)->getJson("/api/v1/mis-estudiantes/{$est->id}/boletas/{$boleta->id}/descargar")->assertNotFound();

        // 7. Despublicar oculta tanto /boletas como /notas
        app(BoletaService::class)->despublicarBoleta($boleta);

        comoUsuario($rep)->getJson("/api/v1/mis-estudiantes/{$est->id}/boletas")->assertOk()->assertJsonCount(0, 'data');
        comoUsuario($rep)->getJson("/api/v1/mis-estudiantes/{$est->id}/boletas/{$boleta->id}/descargar")->assertNotFound();
        comoUsuario($rep)->getJson("/api/v1/mis-estudiantes/{$est->id}/notas")->assertOk()->assertJsonCount(0, 'data.materias');
    });

    test('en Primaria oculta final_primaria hasta que la boleta publicada llegue a lapso_hasta = 3', function () {
        Storage::fake('local');

        $admin = usuarioCon(Role::Admin);
        $rep = usuarioCon(Role::Representante);

        $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $lapsos = $periodo->lapsos()->orderBy('numero')->get();

        $plan = PlanEstudio::factory()->primaria()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $mat = Materia::factory()->create(['nombre' => 'Lengua']);
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $mat->id]);
        $seccion = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id]);

        $est = Estudiante::factory()->create();
        $est->representantes()->attach($rep->id, ['parentesco' => Parentesco::Padre->value, 'principal' => true]);
        $insc = Inscripcion::factory()->create(['periodo_escolar_id' => $periodo->id, 'seccion_id' => $seccion->id, 'estudiante_id' => $est->id]);

        NotaLapso::factory()->literal(NotaLiteral::A, 'Sobresaliente en L1')->create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $mat->id,
            'lapso_id' => $lapsos[0]->id,
            'cargada_por' => $admin->id,
        ]);
        CalificacionFinalPrimaria::query()->create([
            'inscripcion_id' => $insc->id,
            'nota_literal' => NotaLiteral::A,
            'apreciacion_final' => 'Cierre excelente.',
            'confirmada_por' => $admin->id,
            'confirmada_at' => now(),
        ]);

        $generador = app(GeneradorBoletaPdf::class);
        $generador->generar($insc, 1, $admin, null, true);

        comoUsuario($rep)
            ->getJson("/api/v1/mis-estudiantes/{$est->id}/notas")
            ->assertOk()
            ->assertJsonPath('data.materias.0.lapsos.1.nota_literal', 'A')
            ->assertJsonPath('data.final_primaria', null);

        $generador->generar($insc, 3, $admin, null, true);

        comoUsuario($rep)
            ->getJson("/api/v1/mis-estudiantes/{$est->id}/notas")
            ->assertOk()
            ->assertJsonPath('data.final_primaria.nota_literal', 'A');
    });
});
