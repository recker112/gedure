<?php

use App\Enums\Academico\EstadoMateriaPendiente;
use App\Enums\Notas\NotaLiteral;
use App\Enums\Role;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Materia;
use App\Models\Academico\MateriaPendiente;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Notas\NotaHistorial;
use App\Models\Notas\NotaLapso;
use App\Models\Usuarios\Estudiante;

/**
 * Evaluaciones de revisión (1.ª y 2.ª forma), momentos de materias pendientes,
 * calificación final anual de Primaria, bloqueos 422 en Fase 2 y enriquecimiento
 * de `TransicionPeriodoService` (docs/fases/fase-3-notas.md §4.3 y §4.5).
 */
describe('revisiones finales en Media Técnica', function () {
    test('registra 1.ª y 2.ª forma de revisión, exige 1.ª reprobada y bloquea en materia aprobada', function () {
        $admin = usuarioCon(Role::Admin);
        $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $lapsos = $periodo->lapsos()->orderBy('numero')->get();

        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->orderBy('orden')->firstOrFail();
        $matReprobada = Materia::factory()->create(['codigo' => 'FIS', 'nombre' => 'Física']);
        $matAprobada = Materia::factory()->create(['codigo' => 'MAT', 'nombre' => 'Matemática']);
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $matReprobada->id, 'orden' => 1]);
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $matAprobada->id, 'orden' => 2]);

        $seccion = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id]);
        $insc = Inscripcion::factory()->create(['periodo_escolar_id' => $periodo->id, 'seccion_id' => $seccion->id]);

        // Cargar 3 lapsos: Física = 8, 9, 8 (prom 8 < 10); Matemática = 15, 16, 17 (prom 16 >= 10)
        foreach ([8, 9, 8] as $idx => $nota) {
            NotaLapso::factory()->create([
                'inscripcion_id' => $insc->id,
                'materia_id' => $matReprobada->id,
                'lapso_id' => $lapsos[$idx]->id,
                'nota_numerica' => $nota,
                'cargada_por' => $admin->id,
            ]);
        }
        foreach ([15, 16, 17] as $idx => $nota) {
            NotaLapso::factory()->create([
                'inscripcion_id' => $insc->id,
                'materia_id' => $matAprobada->id,
                'lapso_id' => $lapsos[$idx]->id,
                'nota_numerica' => $nota,
                'cargada_por' => $admin->id,
            ]);
        }

        // Listado de revisiones solo incluye Física (reprobada)
        comoUsuario($admin)
            ->getJson(route('notas.secciones.revisiones', $seccion->id))
            ->assertOk()
            ->assertJsonCount(1, 'data.estudiantes')
            ->assertJsonCount(1, 'data.estudiantes.0.materias_revision')
            ->assertJsonPath('data.estudiantes.0.materias_revision.0.promedio_final', 8)
            ->assertJsonPath('data.estudiantes.0.materias_revision.0.aprobada', false);

        // No puede registrar revisión en Matemática (ya aprobada) -> 422
        comoUsuario($admin)
            ->putJson(route('notas.revision.guardar', [$insc->id, $matAprobada->id]), [
                'forma' => 1,
                'nota_numerica' => 18,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.revision_materia_ya_aprobada'));

        // No puede registrar 2.ª forma sin 1.ª -> 422
        comoUsuario($admin)
            ->putJson(route('notas.revision.guardar', [$insc->id, $matReprobada->id]), [
                'forma' => 2,
                'nota_numerica' => 12,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.revision_requiere_forma_1'));

        // Registrar 1.ª forma reprobada (7) y luego 2.ª forma aprobada (13)
        comoUsuario($admin)
            ->putJson(route('notas.revision.guardar', [$insc->id, $matReprobada->id]), [
                'forma' => 1,
                'nota_numerica' => 7,
            ])
            ->assertOk()
            ->assertJsonPath('data.nota_numerica', 7);

        comoUsuario($admin)
            ->putJson(route('notas.revision.guardar', [$insc->id, $matReprobada->id]), [
                'forma' => 2,
                'nota_numerica' => 13,
            ])
            ->assertOk()
            ->assertJsonPath('data.nota_numerica', 13);

        comoUsuario($admin)
            ->getJson(route('notas.secciones.revisiones', $seccion->id))
            ->assertOk()
            ->assertJsonPath('data.estudiantes.0.materias_revision.0.definitiva', 13)
            ->assertJsonPath('data.estudiantes.0.materias_revision.0.aprobada', true);

        expect(NotaHistorial::where('entidad_tipo', NotaHistorial::TIPO_REVISION_FINAL)->count())->toBe(2);

        // Si se actualiza 1.ª forma a aprobada (12), no debe permitir 2.ª forma (en otra materia/estudiante)
        $insc2 = Inscripcion::factory()->create(['periodo_escolar_id' => $periodo->id, 'seccion_id' => $seccion->id]);
        foreach ([7, 8, 8] as $idx => $nota) {
            NotaLapso::factory()->create([
                'inscripcion_id' => $insc2->id,
                'materia_id' => $matReprobada->id,
                'lapso_id' => $lapsos[$idx]->id,
                'nota_numerica' => $nota,
                'cargada_por' => $admin->id,
            ]);
        }
        comoUsuario($admin)
            ->putJson(route('notas.revision.guardar', [$insc2->id, $matReprobada->id]), ['forma' => 1, 'nota_numerica' => 12])
            ->assertOk();

        comoUsuario($admin)
            ->putJson(route('notas.revision.guardar', [$insc2->id, $matReprobada->id]), ['forma' => 2, 'nota_numerica' => 15])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.revision_forma_1_aprobada'));
    });
});

describe('momentos de materias pendientes', function () {
    test('aprobar en un momento marca MateriaPendiente como aprobada y reprobar el 4.º momento como reprobada', function () {
        $admin = usuarioCon(Role::Admin);
        $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado1 = $plan->grados()->orderBy('orden')->firstOrFail();
        $grado2 = $plan->grados()->orderBy('orden')->skip(1)->firstOrFail();

        $m1 = Materia::factory()->create();
        $m2 = Materia::factory()->create();
        $seccion = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado2->id]);
        $insc = Inscripcion::factory()->create(['periodo_escolar_id' => $periodo->id, 'seccion_id' => $seccion->id]);

        $mpAprobar = MateriaPendiente::factory()->create([
            'inscripcion_id' => $insc->id,
            'estudiante_id' => $insc->estudiante_id,
            'materia_id' => $m1->id,
            'grado_origen_id' => $grado1->id,
        ]);

        // Momento 1 reprobado (8): sigue pendiente
        comoUsuario($admin)
            ->postJson(route('notas.pendientes.evaluaciones.store', $mpAprobar->id), ['momento' => 1, 'nota_numerica' => 8])
            ->assertCreated()
            ->assertJsonPath('data.materia_pendiente.estado', EstadoMateriaPendiente::Pendiente->value);

        // Momento 1 duplicado -> 422
        comoUsuario($admin)
            ->postJson(route('notas.pendientes.evaluaciones.store', $mpAprobar->id), ['momento' => 1, 'nota_numerica' => 12])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.pendiente_momento_duplicado'));

        // Momento 2 aprobado (14) -> estado aprobada + resuelta_at
        comoUsuario($admin)
            ->postJson(route('notas.pendientes.evaluaciones.store', $mpAprobar->id), ['momento' => 2, 'nota_numerica' => 14])
            ->assertCreated()
            ->assertJsonPath('data.materia_pendiente.estado', EstadoMateriaPendiente::Aprobada->value);

        // Ya aprobada no admite más momentos -> 422
        comoUsuario($admin)
            ->postJson(route('notas.pendientes.evaluaciones.store', $mpAprobar->id), ['momento' => 3, 'nota_numerica' => 16])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.pendiente_ya_aprobada'));

        // Otra materia pendiente reprobada en 4.º momento -> estado reprobada
        $mpReprobar = MateriaPendiente::factory()->create([
            'inscripcion_id' => $insc->id,
            'estudiante_id' => $insc->estudiante_id,
            'materia_id' => $m2->id,
            'grado_origen_id' => $grado1->id,
        ]);

        comoUsuario($admin)
            ->postJson(route('notas.pendientes.evaluaciones.store', $mpReprobar->id), ['momento' => 4, 'nota_numerica' => 6])
            ->assertCreated()
            ->assertJsonPath('data.materia_pendiente.estado', EstadoMateriaPendiente::Reprobada->value);
    });
});

describe('calificación final anual de Primaria', function () {
    test('calcula literal sugerido y permite confirmar al docente guía (403 a profesor ajeno)', function () {
        $guia = usuarioCon(Role::Profesor);
        $ajeno = usuarioCon(Role::Profesor);
        $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $lapsos = $periodo->lapsos()->orderBy('numero')->get();

        $plan = PlanEstudio::factory()->primaria()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $materia = Materia::factory()->create();
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $materia->id]);

        $seccion = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado->id,
            'docente_guia_id' => $guia->id,
        ]);
        $insc = Inscripcion::factory()->create(['periodo_escolar_id' => $periodo->id, 'seccion_id' => $seccion->id]);

        foreach ([NotaLiteral::A, NotaLiteral::B, NotaLiteral::A] as $idx => $lit) {
            NotaLapso::factory()->literal($lit)->create([
                'inscripcion_id' => $insc->id,
                'materia_id' => $materia->id,
                'lapso_id' => $lapsos[$idx]->id,
                'cargada_por' => $guia->id,
            ]);
        }

        comoUsuario($guia)
            ->getJson(route('notas.secciones.final-primaria', $seccion->id))
            ->assertOk()
            ->assertJsonPath('data.puede_confirmar', true)
            ->assertJsonPath('data.estudiantes.0.literal_sugerido', 'A');

        // Profesor ajeno -> 403
        comoUsuario($ajeno)
            ->putJson(route('notas.secciones.final-primaria.guardar', $seccion->id), [
                'calificaciones' => [[
                    'inscripcion_id' => $insc->id,
                    'nota_literal' => 'A',
                    'apreciacion_final' => 'Excelente rendimiento integral durante todo el año escolar.',
                ]],
            ])
            ->assertForbidden();

        // Docente guía confirma
        comoUsuario($guia)
            ->putJson(route('notas.secciones.final-primaria.guardar', $seccion->id), [
                'calificaciones' => [[
                    'inscripcion_id' => $insc->id,
                    'nota_literal' => 'A',
                    'apreciacion_final' => 'Excelente rendimiento integral durante todo el año escolar.',
                ]],
            ])
            ->assertOk()
            ->assertJsonPath('data.saved', 1);

        expect(NotaHistorial::where('entidad_tipo', NotaHistorial::TIPO_FINAL_PRIMARIA)->count())->toBe(1);
    });
});

describe('integración Fase 2: bloqueos 422 y transición con materias reprobadas', function () {
    test('bloquea borrar inscripción o retirar materia del pensum si existen notas y enriquece previsualización de transición', function () {
        $admin = usuarioCon(Role::Admin);
        $origen = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $destino = PeriodoEscolar::factory()->conLapsos()->create();
        $lapsos = $origen->lapsos()->orderBy('numero')->get();

        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado1 = $plan->grados()->orderBy('orden')->firstOrFail();
        $grado2 = $plan->grados()->orderBy('orden')->skip(1)->firstOrFail();

        $mat = Materia::factory()->create(['codigo' => 'QUIM', 'nombre' => 'Química']);
        PensumMateria::factory()->create(['grado_id' => $grado1->id, 'materia_id' => $mat->id]);

        $secOrigen = Seccion::factory()->create(['periodo_escolar_id' => $origen->id, 'grado_id' => $grado1->id, 'letra' => 'A']);
        Seccion::factory()->create(['periodo_escolar_id' => $destino->id, 'grado_id' => $grado2->id, 'letra' => 'A']);

        $est = Estudiante::factory()->create();
        $insc = Inscripcion::factory()->create([
            'periodo_escolar_id' => $origen->id,
            'seccion_id' => $secOrigen->id,
            'estudiante_id' => $est->id,
        ]);

        foreach ([7, 8, 9] as $idx => $nota) {
            NotaLapso::factory()->create([
                'inscripcion_id' => $insc->id,
                'materia_id' => $mat->id,
                'lapso_id' => $lapsos[$idx]->id,
                'nota_numerica' => $nota,
                'cargada_por' => $admin->id,
            ]);
        }

        // Bloqueo 422 al borrar inscripción con notas
        comoUsuario($admin)
            ->deleteJson(route('academico.inscripciones.destroy', $insc->id))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.inscripcion_con_dependencias_no_eliminable'));

        // Bloqueo 422 al retirar materia del pensum que ya tiene notas
        comoUsuario($admin)
            ->putJson(route('academico.grados.pensum.sync', $grado1->id), ['materias' => []])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.pensum_materia_en_uso'));

        // Previsualización de transición sugiere la materia reprobada como pendiente
        comoUsuario($admin)
            ->getJson(route('academico.periodos.transicion.preview', $origen->id).'?periodo_destino_id='.$destino->id)
            ->assertOk()
            ->assertJsonPath('data.secciones_origen.0.inscripciones.0.materias_pendientes_sugeridas', [$mat->id])
            ->assertJsonPath('data.secciones_origen.0.inscripciones.0.materias_reprobadas.0.definitiva', 8);

        // Si aprueba en revisión (12), desaparece de materias_pendientes_sugeridas
        comoUsuario($admin)
            ->putJson(route('notas.revision.guardar', [$insc->id, $mat->id]), ['forma' => 1, 'nota_numerica' => 12])
            ->assertOk();

        comoUsuario($admin)
            ->getJson(route('academico.periodos.transicion.preview', $origen->id).'?periodo_destino_id='.$destino->id)
            ->assertOk()
            ->assertJsonPath('data.secciones_origen.0.inscripciones.0.materias_pendientes_sugeridas', []);
    });
});
