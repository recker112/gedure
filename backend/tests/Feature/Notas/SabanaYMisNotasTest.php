<?php

use App\Enums\Academico\EstadoLapso;
use App\Enums\Documentos\EstadoBoleta;
use App\Enums\Notas\NotaLiteral;
use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Models\Academico\Asignacion;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Materia;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Documentos\Boleta;
use App\Models\Notas\CalificacionFinalPrimaria;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Models\Usuarios\Estudiante;
use OpenSpout\Reader\XLSX\Reader;

/**
 * Hub de carga (`GET /notas/panel`), sábana digital consolidada, exportación `.xlsx`
 * y consulta de notas en `mis-estudiantes` (docs/fases/fase-3-notas.md §4.4).
 */
describe('Hub de notas (GET /notas/panel) y sábana digital', function () {
    test('panel muestra progreso de carga y acota materias/secciones al profesor; sábana calcula definitivas y exporta .xlsx', function () {
        $admin = usuarioCon(Role::Admin);
        $profMat = usuarioCon(Role::Profesor);
        $guia = usuarioCon(Role::Profesor);
        $ajeno = usuarioCon(Role::Profesor);

        $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $lapsos = $periodo->lapsos()->orderBy('numero')->get();
        $lapsos[0]->update(['estado' => EstadoLapso::Activo, 'carga_abierta' => true]);

        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->orderBy('orden')->firstOrFail();
        $mat1 = Materia::factory()->create(['codigo' => 'MAT', 'nombre' => 'Matemática', 'nombre_corto' => 'Mat.']);
        $mat2 = Materia::factory()->create(['codigo' => 'FIS', 'nombre' => 'Física', 'nombre_corto' => 'Fís.']);
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $mat1->id, 'orden' => 1]);
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $mat2->id, 'orden' => 2]);

        $seccion = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado->id,
            'letra' => 'A',
            'docente_guia_id' => $guia->id,
        ]);
        Asignacion::factory()->create(['seccion_id' => $seccion->id, 'materia_id' => $mat1->id, 'profesor_id' => $profMat->id]);

        $est = Estudiante::factory()->create(['apellidos' => 'Alvarado', 'nombres' => 'Andrés']);
        $insc = Inscripcion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'seccion_id' => $seccion->id,
            'estudiante_id' => $est->id,
            'numero_lista' => 1,
        ]);

        // Mat1: 15, 16, 17 -> Def 16 (aprobada)
        foreach ([15, 16, 17] as $idx => $n) {
            NotaLapso::factory()->create([
                'inscripcion_id' => $insc->id,
                'materia_id' => $mat1->id,
                'lapso_id' => $lapsos[$idx]->id,
                'nota_numerica' => $n,
                'cargada_por' => $profMat->id,
            ]);
        }
        // Mat2: 7, 8, 8 -> Prom 8, Revisión forma 1 = 12 -> Def 12 (aprobada con revisión)
        foreach ([7, 8, 8] as $idx => $n) {
            NotaLapso::factory()->create([
                'inscripcion_id' => $insc->id,
                'materia_id' => $mat2->id,
                'lapso_id' => $lapsos[$idx]->id,
                'nota_numerica' => $n,
                'cargada_por' => $admin->id,
            ]);
        }
        RevisionFinal::create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $mat2->id,
            'forma' => 1,
            'nota_numerica' => 12,
            'registrada_por' => $admin->id,
        ]);

        // Panel del profesor: solo ve su materia (Mat1) con 1/1 cargadas
        comoUsuario($profMat)
            ->getJson(route('notas.panel'))
            ->assertOk()
            ->assertJsonCount(1, 'data.secciones')
            ->assertJsonCount(1, 'data.secciones.0.materias')
            ->assertJsonPath('data.secciones.0.materias.0.id', $mat1->id)
            ->assertJsonPath('data.secciones.0.materias.0.cargadas', 1)
            ->assertJsonPath('data.secciones.0.materias.0.total_estudiantes', 1);

        // Sábana del profesor de materia: solo columna Mat1
        comoUsuario($profMat)
            ->getJson(route('notas.secciones.sabana', $seccion->id))
            ->assertOk()
            ->assertJsonCount(1, 'data.materias')
            ->assertJsonPath('data.materias.0.id', $mat1->id);

        // Sábana del docente guía: ve ambas columnas
        comoUsuario($guia)
            ->getJson(route('notas.secciones.sabana', $seccion->id))
            ->assertOk()
            ->assertJsonCount(2, 'data.materias')
            ->assertJsonPath("data.estudiantes.0.materias.{$mat1->id}.definitiva", 16)
            ->assertJsonPath("data.estudiantes.0.materias.{$mat2->id}.promedio_final", 8)
            ->assertJsonPath("data.estudiantes.0.materias.{$mat2->id}.definitiva", 12)
            ->assertJsonPath('data.estudiantes.0.resumen.aprobadas', 2)
            ->assertJsonPath('data.estudiantes.0.resumen.reprobadas', 0);

        // Profesor ajeno -> 403 en sábana
        comoUsuario($ajeno)
            ->getJson(route('notas.secciones.sabana', $seccion->id))
            ->assertForbidden();

        // Profesor sin permiso no puede exportar .xlsx -> 403
        comoUsuario($profMat)
            ->get(route('notas.secciones.sabana.exportar', $seccion->id))
            ->assertForbidden();

        // Admin exporta .xlsx legible con OpenSpout
        $response = comoUsuario($admin)
            ->get(route('notas.secciones.sabana.exportar', $seccion->id))
            ->assertOk();

        expect($response->headers->get('content-type'))->toContain('spreadsheetml.sheet');

        $tmp = tempnam(sys_get_temp_dir(), 'sabana_').'.xlsx';
        file_put_contents($tmp, $response->streamedContent());

        try {
            $reader = new Reader;
            $reader->open($tmp);
            $filas = [];
            foreach ($reader->getSheetIterator() as $sheet) {
                foreach ($sheet->getRowIterator() as $row) {
                    $filas[] = $row->toArray();
                }
            }
            $reader->close();

            expect($filas[0][0])->toContain('La Candelaria')
                ->and($filas[2])->toContain('Mat. L1', 'Mat. Def', 'Fís. Def', 'Aprobadas')
                ->and($filas[3])->toContain('Alvarado, Andrés', 16, 12);
        } finally {
            @unlink($tmp);
        }
    });
});

describe('consulta de notas del representante (GET /mis-estudiantes/{id}/notas)', function () {
    test('representante ve las notas de su estudiante (Primaria) y recibe 404 en estudiante ajeno', function () {
        $rep = usuarioCon(Role::Representante);
        $otroRep = usuarioCon(Role::Representante);
        $admin = usuarioCon(Role::Admin);

        $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $lapsos = $periodo->lapsos()->orderBy('numero')->get();

        $plan = PlanEstudio::factory()->primaria()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $materia = Materia::factory()->create(['nombre' => 'Áreas Integradas']);
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $materia->id]);

        $seccion = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id]);
        $est = Estudiante::factory()->create();
        $est->representantes()->attach($rep->id, [
            'parentesco' => Parentesco::Madre->value,
            'principal' => true,
        ]);

        $insc = Inscripcion::factory()->create(['periodo_escolar_id' => $periodo->id, 'seccion_id' => $seccion->id, 'estudiante_id' => $est->id]);

        NotaLapso::factory()->literal(NotaLiteral::A, 'Destacada participación en lectura.')->create([
            'inscripcion_id' => $insc->id,
            'materia_id' => $materia->id,
            'lapso_id' => $lapsos[0]->id,
            'cargada_por' => $admin->id,
        ]);

        CalificacionFinalPrimaria::create([
            'inscripcion_id' => $insc->id,
            'nota_literal' => NotaLiteral::A,
            'apreciacion_final' => 'Excelente cierre de grado.',
            'confirmada_por' => $admin->id,
            'confirmada_at' => now(),
        ]);

        Boleta::query()->create([
            'inscripcion_id' => $insc->id,
            'seccion_id' => $seccion->id,
            'periodo_escolar_id' => $periodo->id,
            'lapso_hasta' => 3,
            'estado' => EstadoBoleta::Publicada,
            'archivo' => 'documentos/boletas/demo.pdf',
            'hash_datos' => str_repeat('a', 64),
            'generada_por' => $admin->id,
            'generada_at' => now(),
            'publicada_por' => $admin->id,
            'publicada_at' => now(),
        ]);

        comoUsuario($rep)
            ->getJson(route('mis-estudiantes.estudiante.notas', $est->id))
            ->assertOk()
            ->assertJsonPath('data.inscripcion.escala', 'literal')
            ->assertJsonPath('data.boleta_publicada.lapso_hasta', 3)
            ->assertJsonPath('data.materias.0.lapsos.1.nota_literal', 'A')
            ->assertJsonPath('data.final_primaria.nota_literal', 'A');

        comoUsuario($otroRep)
            ->getJson(route('mis-estudiantes.estudiante.notas', $est->id))
            ->assertNotFound();
    });
});
