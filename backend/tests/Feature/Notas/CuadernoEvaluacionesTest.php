<?php

use App\Enums\Academico\EstadoLapso;
use App\Enums\Notas\AccionHistorialNota;
use App\Enums\Notas\OrigenNota;
use App\Enums\Role;
use App\Models\Academico\Asignacion;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Materia;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Notas\CalificacionParcial;
use App\Models\Notas\EvaluacionParcial;
use App\Models\Notas\NotaHistorial;
use App\Models\Notas\NotaLapso;
use App\Models\Usuarios\Estudiante;

/**
 * Cuaderno de evaluaciones parciales opcional (enfoque híbrido):
 * CRUD, límite de 100%, guardado en lote y volcado a `notas_lapso`
 * (docs/fases/fase-3-notas.md §4.2).
 */
function prepararCuaderno(bool $cargaAbierta = true): array
{
    $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
    $lapso = $periodo->lapsos()->where('numero', 1)->firstOrFail();
    $lapso->update(['estado' => EstadoLapso::Activo, 'carga_abierta' => $cargaAbierta]);

    $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
    $grado = $plan->grados()->orderBy('orden')->firstOrFail();
    $materia = Materia::factory()->create(['codigo' => 'PROG1', 'nombre' => 'Programación I']);
    PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $materia->id, 'orden' => 1]);

    $profesor = usuarioCon(Role::Profesor);
    $otroProfesor = usuarioCon(Role::Profesor);

    $seccion = Seccion::factory()->create([
        'periodo_escolar_id' => $periodo->id,
        'grado_id' => $grado->id,
        'letra' => 'A',
    ]);
    Asignacion::factory()->create([
        'seccion_id' => $seccion->id,
        'materia_id' => $materia->id,
        'profesor_id' => $profesor->id,
    ]);

    $est1 = Estudiante::factory()->create(['apellidos' => 'Alvarado', 'nombres' => 'Andrés']);
    $est2 = Estudiante::factory()->create(['apellidos' => 'Brito', 'nombres' => 'Sofía']);

    $insc1 = Inscripcion::factory()->create([
        'periodo_escolar_id' => $periodo->id,
        'seccion_id' => $seccion->id,
        'estudiante_id' => $est1->id,
        'numero_lista' => 1,
    ]);
    $insc2 = Inscripcion::factory()->create([
        'periodo_escolar_id' => $periodo->id,
        'seccion_id' => $seccion->id,
        'estudiante_id' => $est2->id,
        'numero_lista' => 2,
    ]);

    return compact('periodo', 'lapso', 'plan', 'grado', 'materia', 'profesor', 'otroProfesor', 'seccion', 'insc1', 'insc2');
}

describe('CRUD de evaluaciones parciales y control de acceso', function () {
    test('profesor asignado crea, edita y elimina evaluaciones respetando tope de 100%; profesor ajeno recibe 403', function () {
        $ctx = prepararCuaderno();

        // Profesor ajeno -> 403
        comoUsuario($ctx['otroProfesor'])
            ->getJson(route('notas.cuaderno.show', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]))
            ->assertForbidden();

        // Crear evaluación 1 (40%)
        $ev1 = comoUsuario($ctx['profesor'])
            ->postJson(route('notas.cuaderno.evaluaciones.store', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]), [
                'titulo' => 'Taller práctico 1',
                'fecha' => '2026-10-15',
                'porcentaje' => 40,
            ])
            ->assertCreated()
            ->json('data');

        // Intentar añadir 70% (40 + 70 = 110 > 100) -> 422
        comoUsuario($ctx['profesor'])
            ->postJson(route('notas.cuaderno.evaluaciones.store', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]), [
                'titulo' => 'Examen final',
                'porcentaje' => 70,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.cuaderno_porcentaje_excedido'));

        // Crear evaluación 2 (60%) -> total 100%
        $ev2 = comoUsuario($ctx['profesor'])
            ->postJson(route('notas.cuaderno.evaluaciones.store', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]), [
                'titulo' => 'Proyecto de lapso',
                'porcentaje' => 60,
            ])
            ->assertCreated()
            ->json('data');

        // Editar evaluación 1 a 30%
        comoUsuario($ctx['profesor'])
            ->patchJson(route('notas.cuaderno.evaluaciones.update', $ev1['id']), [
                'porcentaje' => 30,
            ])
            ->assertOk()
            ->assertJsonPath('data.porcentaje', 30);

        // Planilla de lapso refleja tiene_cuaderno = true
        comoUsuario($ctx['profesor'])
            ->getJson(route('notas.lapso.planilla', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]))
            ->assertOk()
            ->assertJsonPath('data.tiene_cuaderno', true);

        // Profesor ajeno no puede borrar (403)
        comoUsuario($ctx['otroProfesor'])
            ->deleteJson(route('notas.cuaderno.evaluaciones.destroy', $ev2['id']))
            ->assertForbidden();

        // Profesor propietario sí borra
        comoUsuario($ctx['profesor'])
            ->deleteJson(route('notas.cuaderno.evaluaciones.destroy', $ev2['id']))
            ->assertOk();

        expect(EvaluacionParcial::count())->toBe(1);
    });

    test('bloquea 422 en Primaria y en lapso cerrado', function () {
        $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $lapso = $periodo->lapsos()->where('numero', 1)->firstOrFail();
        $lapso->update(['estado' => EstadoLapso::Activo, 'carga_abierta' => true]);

        $planPrimaria = PlanEstudio::factory()->primaria()->conGradosPlantilla()->create();
        $grado = $planPrimaria->grados()->firstOrFail();
        $materia = Materia::factory()->create();
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $materia->id]);
        $seccion = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id]);

        $admin = usuarioCon(Role::Admin);

        comoUsuario($admin)
            ->getJson(route('notas.cuaderno.show', [$seccion->id, $materia->id, $lapso->id]))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.cuaderno_solo_numerica'));

        // Media Técnica con lapso cerrado -> 422 al crear
        $ctx = prepararCuaderno();
        $ctx['lapso']->update(['estado' => EstadoLapso::Cerrado, 'carga_abierta' => false]);

        comoUsuario($ctx['profesor'])
            ->postJson(route('notas.cuaderno.evaluaciones.store', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]), [
                'titulo' => 'Parcial tardío',
                'porcentaje' => 50,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.cuaderno_lapso_cerrado'));
    });
});

describe('calificaciones parciales y volcado ponderado al lapso', function () {
    test('calcula el acumulado y vuelca definitivas con origen=cuaderno e historial volcada_cuaderno', function () {
        $ctx = prepararCuaderno(cargaAbierta: true);

        $ev1 = EvaluacionParcial::factory()->create([
            'seccion_id' => $ctx['seccion']->id,
            'materia_id' => $ctx['materia']->id,
            'lapso_id' => $ctx['lapso']->id,
            'titulo' => 'Taller (40%)',
            'porcentaje' => 40,
            'orden' => 1,
            'creada_por' => $ctx['profesor']->id,
        ]);
        $ev2 = EvaluacionParcial::factory()->create([
            'seccion_id' => $ctx['seccion']->id,
            'materia_id' => $ctx['materia']->id,
            'lapso_id' => $ctx['lapso']->id,
            'titulo' => 'Examen (60%)',
            'porcentaje' => 60,
            'orden' => 2,
            'creada_por' => $ctx['profesor']->id,
        ]);

        // Guardar parciales:
        // insc1: 15*0.4 + 18*0.6 = 6 + 10.8 = 16.8 -> 17
        // insc2: 14*0.4 + (vacía en ev2) -> solo se vuelca si tratar_vacias_como_cero = true (5.6 -> 6)
        comoUsuario($ctx['profesor'])
            ->putJson(route('notas.cuaderno.calificaciones.guardar', $ev1->id), [
                'calificaciones' => [
                    ['inscripcion_id' => $ctx['insc1']->id, 'nota_numerica' => 15],
                    ['inscripcion_id' => $ctx['insc2']->id, 'nota_numerica' => 14],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.saved', 2);

        comoUsuario($ctx['profesor'])
            ->putJson(route('notas.cuaderno.calificaciones.guardar', $ev2->id), [
                'calificaciones' => [
                    ['inscripcion_id' => $ctx['insc1']->id, 'nota_numerica' => 18],
                    ['inscripcion_id' => $ctx['insc2']->id, 'nota_numerica' => null],
                ],
            ])
            ->assertOk();

        // Ver cuaderno: insc1 proyectada 17, insc2 proyectada null (con ceros: 6)
        comoUsuario($ctx['profesor'])
            ->getJson(route('notas.cuaderno.show', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]))
            ->assertOk()
            ->assertJsonPath('data.porcentaje_total', 100)
            ->assertJsonPath('data.puede_volcar', true)
            ->assertJsonPath('data.estudiantes.0.nota_proyectada', 17)
            ->assertJsonPath('data.estudiantes.1.nota_proyectada', null)
            ->assertJsonPath('data.estudiantes.1.nota_proyectada_con_ceros', 6);

        // Volcar sin tratar vacías como cero -> 1 guardada (insc1), 1 omitida (insc2)
        comoUsuario($ctx['profesor'])
            ->postJson(route('notas.cuaderno.volcar', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]), [])
            ->assertOk()
            ->assertJsonPath('data.saved', 1)
            ->assertJsonPath('data.skipped', 1);

        $nota1 = NotaLapso::where('inscripcion_id', $ctx['insc1']->id)->firstOrFail();
        expect($nota1->nota_numerica)->toBe(17)
            ->and($nota1->origen)->toBe(OrigenNota::Cuaderno);

        $hist = NotaHistorial::latest('id')->firstOrFail();
        expect($hist->accion)->toBe(AccionHistorialNota::VolcadaCuaderno)
            ->and($hist->valor_nuevo['nota_numerica'])->toBe(17);

        // Volcar con tratar_vacias_como_cero = true -> ahora guarda insc2 con 6 e insc1 queda unchanged
        comoUsuario($ctx['profesor'])
            ->postJson(route('notas.cuaderno.volcar', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]), [
                'tratar_vacias_como_cero' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.saved', 1)
            ->assertJsonPath('data.unchanged', 1)
            ->assertJsonPath('data.skipped', 0);

        expect(NotaLapso::where('inscripcion_id', $ctx['insc2']->id)->value('nota_numerica'))->toBe(6);

        // Limpiar una celda con null funciona
        comoUsuario($ctx['profesor'])
            ->putJson(route('notas.cuaderno.calificaciones.guardar', $ev1->id), [
                'calificaciones' => [['inscripcion_id' => $ctx['insc2']->id, 'nota_numerica' => null]],
            ])
            ->assertOk()
            ->assertJsonPath('data.deleted', 1);

        expect(CalificacionParcial::where('evaluacion_parcial_id', $ev1->id)->where('inscripcion_id', $ctx['insc2']->id)->exists())->toBeFalse();
    });

    test('bloquea 422 al volcar si el total de porcentajes no es 100% o si carga_abierta es false', function () {
        $ctx = prepararCuaderno(cargaAbierta: true);

        EvaluacionParcial::factory()->create([
            'seccion_id' => $ctx['seccion']->id,
            'materia_id' => $ctx['materia']->id,
            'lapso_id' => $ctx['lapso']->id,
            'porcentaje' => 50,
            'creada_por' => $ctx['profesor']->id,
        ]);

        // Solo suma 50% -> 422
        comoUsuario($ctx['profesor'])
            ->postJson(route('notas.cuaderno.volcar', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.cuaderno_requiere_100'));

        // Completar 100% pero cerrar carga -> 422 carga_cerrada
        $ev2 = EvaluacionParcial::factory()->create([
            'seccion_id' => $ctx['seccion']->id,
            'materia_id' => $ctx['materia']->id,
            'lapso_id' => $ctx['lapso']->id,
            'porcentaje' => 50,
            'creada_por' => $ctx['profesor']->id,
        ]);
        CalificacionParcial::factory()->create([
            'evaluacion_parcial_id' => EvaluacionParcial::where('porcentaje', 50)->firstOrFail()->id,
            'inscripcion_id' => $ctx['insc1']->id,
            'nota_numerica' => 15,
            'cargada_por' => $ctx['profesor']->id,
        ]);
        CalificacionParcial::factory()->create([
            'evaluacion_parcial_id' => $ev2->id,
            'inscripcion_id' => $ctx['insc1']->id,
            'nota_numerica' => 15,
            'cargada_por' => $ctx['profesor']->id,
        ]);

        $ctx['lapso']->update(['carga_abierta' => false]);

        comoUsuario($ctx['profesor'])
            ->postJson(route('notas.cuaderno.volcar', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.carga_cerrada'));
    });
});
