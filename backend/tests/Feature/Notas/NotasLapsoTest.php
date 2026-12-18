<?php

use App\Enums\Academico\EstadoLapso;
use App\Enums\Notas\AccionHistorialNota;
use App\Enums\Notas\NotaLiteral;
use App\Enums\Notas\OrigenNota;
use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Academico\Asignacion;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Materia;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Notas\NotaHistorial;
use App\Models\Notas\NotaLapso;
use App\Models\Usuarios\Estudiante;

/**
 * Carga de notas definitivas por lapso, control de acceso acotado (`NotaPolicy`),
 * correcciones post-cierre con motivo obligatorio y bitácora `notas_historial`
 * (docs/fases/fase-3-notas.md §4.1).
 */
function prepararPlanillaMediaTecnica(bool $cargaAbierta = true): array
{
    $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
    $lapso = $periodo->lapsos()->where('numero', 1)->firstOrFail();
    $lapso->update(['estado' => EstadoLapso::Activo, 'carga_abierta' => $cargaAbierta]);

    $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
    $grado = $plan->grados()->orderBy('orden')->firstOrFail();
    $materia = Materia::factory()->create(['codigo' => 'MAT1', 'nombre' => 'Matemática']);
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

describe('permisos y NotaPolicy', function () {
    test('un representante sin permisos de notas recibe 403', function () {
        $ctx = prepararPlanillaMediaTecnica();

        comoUsuario(usuarioCon(Role::Representante))
            ->getJson(route('notas.lapso.planilla', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]))
            ->assertForbidden();
    });

    test('profesor asignado ve y carga su materia; otro profesor ajeno recibe 403', function () {
        $ctx = prepararPlanillaMediaTecnica();

        comoUsuario($ctx['profesor'])
            ->getJson(route('notas.lapso.planilla', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]))
            ->assertOk()
            ->assertJsonPath('data.puede_editar', true)
            ->assertJsonPath('data.puede_corregir', false)
            ->assertJsonCount(2, 'data.estudiantes');

        comoUsuario($ctx['otroProfesor'])
            ->getJson(route('notas.lapso.planilla', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]))
            ->assertForbidden()
            ->assertJsonPath('msg', __('notas.sin_acceso_planilla'));

        comoUsuario($ctx['otroProfesor'])
            ->putJson(route('notas.lapso.guardar', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]), [
                'notas' => [['inscripcion_id' => $ctx['insc1']->id, 'nota_numerica' => 18]],
            ])
            ->assertForbidden()
            ->assertJsonPath('msg', __('notas.sin_acceso_planilla'));
    });

    test('en Primaria el docente guía puede ver y cargar sin asignación explícita y el owner siempre pasa', function () {
        $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $lapso = $periodo->lapsos()->where('numero', 1)->firstOrFail();
        $lapso->update(['estado' => EstadoLapso::Activo, 'carga_abierta' => true]);

        $plan = PlanEstudio::factory()->primaria()->conGradosPlantilla()->create();
        $grado = $plan->grados()->orderBy('orden')->firstOrFail();
        $materia = Materia::factory()->create(['codigo' => 'INT', 'nombre' => 'Áreas Integradas']);
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $materia->id]);

        $guia = usuarioCon(Role::Profesor);
        $seccion = Seccion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'grado_id' => $grado->id,
            'docente_guia_id' => $guia->id,
        ]);
        $insc = Inscripcion::factory()->create([
            'periodo_escolar_id' => $periodo->id,
            'seccion_id' => $seccion->id,
        ]);

        comoUsuario($guia)
            ->putJson(route('notas.lapso.guardar', [$seccion->id, $materia->id, $lapso->id]), [
                'notas' => [[
                    'inscripcion_id' => $insc->id,
                    'nota_literal' => 'A',
                    'descripcion' => 'Excelente desempeño en lectura y matemática.',
                ]],
            ])
            ->assertOk()
            ->assertJsonPath('data.saved', 1);

        comoUsuario(usuarioCon(Role::Owner))
            ->getJson(route('notas.lapso.planilla', [$seccion->id, $materia->id, $lapso->id]))
            ->assertOk()
            ->assertJsonPath('data.estudiantes.0.nota.nota_literal', 'A');
    });
});

describe('carga en lote, validaciones de escala y ciclo de vida', function () {
    test('guarda en lote en Media Técnica, registra historial solo al cambiar y respeta no-op', function () {
        $ctx = prepararPlanillaMediaTecnica();

        comoUsuario($ctx['profesor'])
            ->putJson(route('notas.lapso.guardar', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]), [
                'notas' => [
                    ['inscripcion_id' => $ctx['insc1']->id, 'nota_numerica' => 17],
                    ['inscripcion_id' => $ctx['insc2']->id, 'nota_numerica' => 14],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.saved', 2)
            ->assertJsonPath('data.unchanged', 0);

        expect(NotaLapso::count())->toBe(2)
            ->and(NotaHistorial::where('accion', AccionHistorialNota::Creada)->count())->toBe(2);

        // Reenviar idéntico para insc1 y cambiar solo insc2 -> 1 saved, 1 unchanged
        comoUsuario($ctx['profesor'])
            ->putJson(route('notas.lapso.guardar', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]), [
                'notas' => [
                    ['inscripcion_id' => $ctx['insc1']->id, 'nota_numerica' => 17],
                    ['inscripcion_id' => $ctx['insc2']->id, 'nota_numerica' => 16],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.saved', 1)
            ->assertJsonPath('data.unchanged', 1);

        $ultima = NotaHistorial::latest('id')->firstOrFail();
        expect($ultima->accion)->toBe(AccionHistorialNota::Actualizada)
            ->and($ultima->valor_anterior['nota_numerica'])->toBe(14)
            ->and($ultima->valor_nuevo['nota_numerica'])->toBe(16);
    });

    test('bloquea 422 si carga_abierta es false, materia fuera de pensum o escala incompatible', function () {
        $ctx = prepararPlanillaMediaTecnica(cargaAbierta: false);

        // Carga cerrada
        comoUsuario($ctx['profesor'])
            ->putJson(route('notas.lapso.guardar', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]), [
                'notas' => [['inscripcion_id' => $ctx['insc1']->id, 'nota_numerica' => 15]],
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.carga_cerrada'));

        // Abrir carga y probar literal en Media Técnica -> 422
        $ctx['lapso']->update(['carga_abierta' => true]);

        comoUsuario($ctx['profesor'])
            ->putJson(route('notas.lapso.guardar', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]), [
                'notas' => [['inscripcion_id' => $ctx['insc1']->id, 'nota_literal' => 'A']],
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.nota_literal_prohibida'));

        // Materia fuera del pensum -> 422
        $otraMateria = Materia::factory()->create();
        comoUsuario(usuarioCon(Role::Admin))
            ->getJson(route('notas.lapso.planilla', [$ctx['seccion']->id, $otraMateria->id, $ctx['lapso']->id]))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.materia_fuera_pensum'));
    });

    test('en Primaria rechaza números y exige literal + descripción', function () {
        $periodo = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $lapso = $periodo->lapsos()->where('numero', 1)->firstOrFail();
        $lapso->update(['estado' => EstadoLapso::Activo, 'carga_abierta' => true]);

        $plan = PlanEstudio::factory()->primaria()->conGradosPlantilla()->create();
        $grado = $plan->grados()->firstOrFail();
        $materia = Materia::factory()->create();
        PensumMateria::factory()->create(['grado_id' => $grado->id, 'materia_id' => $materia->id]);

        $seccion = Seccion::factory()->create(['periodo_escolar_id' => $periodo->id, 'grado_id' => $grado->id]);
        $insc = Inscripcion::factory()->create(['periodo_escolar_id' => $periodo->id, 'seccion_id' => $seccion->id]);
        $admin = usuarioCon(Role::Admin);

        comoUsuario($admin)
            ->putJson(route('notas.lapso.guardar', [$seccion->id, $materia->id, $lapso->id]), [
                'notas' => [['inscripcion_id' => $insc->id, 'nota_numerica' => 18]],
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.nota_numerica_prohibida'));

        comoUsuario($admin)
            ->putJson(route('notas.lapso.guardar', [$seccion->id, $materia->id, $lapso->id]), [
                'notas' => [['inscripcion_id' => $insc->id, 'nota_literal' => NotaLiteral::B->value]],
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('notas.nota_literal_requerida'));
    });
});

describe('corrección post-cierre e historial por cursor', function () {
    test('admin con notas.nota.corregir corrige una nota con lapso cerrado exigiendo motivo y deja bitácora', function () {
        $ctx = prepararPlanillaMediaTecnica(cargaAbierta: true);
        $admin = usuarioCon(Role::Admin);

        $nota = NotaLapso::factory()->create([
            'inscripcion_id' => $ctx['insc1']->id,
            'materia_id' => $ctx['materia']->id,
            'lapso_id' => $ctx['lapso']->id,
            'nota_numerica' => 11,
            'cargada_por' => $ctx['profesor']->id,
        ]);

        // Cerrar lapso
        $ctx['lapso']->update(['estado' => EstadoLapso::Cerrado, 'carga_abierta' => false]);

        // Profesor no puede corregir (403)
        comoUsuario($ctx['profesor'])
            ->patchJson(route('notas.lapso.corregir', $nota->id), [
                'nota_numerica' => 15,
                'motivo' => 'Error de transcripción',
            ])
            ->assertForbidden();

        // Admin sin motivo -> 422
        comoUsuario($admin)
            ->patchJson(route('notas.lapso.corregir', $nota->id), ['nota_numerica' => 15])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('motivo');

        // Admin con motivo -> 200 y origen=correccion
        comoUsuario($admin)
            ->patchJson(route('notas.lapso.corregir', $nota->id), [
                'nota_numerica' => 15,
                'motivo' => 'Recorrección aprobada por consejo docente',
            ])
            ->assertOk()
            ->assertJsonPath('data.nota_numerica', 15)
            ->assertJsonPath('data.origen', OrigenNota::Correccion->value);

        // Alta post-cierre para insc2 que no tenía nota cargada
        comoUsuario($admin)
            ->postJson(route('notas.lapso.corregir.planilla', [$ctx['seccion']->id, $ctx['materia']->id, $ctx['lapso']->id]), [
                'inscripcion_id' => $ctx['insc2']->id,
                'nota_numerica' => 18,
                'motivo' => 'Evaluación extemporánea por reposo médico',
            ])
            ->assertOk()
            ->assertJsonPath('data.nota_numerica', 18)
            ->assertJsonPath('data.origen', OrigenNota::Correccion->value);

        // Consultar historial paginado por cursor de la sección
        $hist = comoUsuario($admin)
            ->getJson(route('notas.secciones.historial', $ctx['seccion']->id))
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->json('data');

        expect($hist[0]['accion'])->toBe(AccionHistorialNota::Corregida->value)
            ->and($hist[0]['motivo'])->toBe('Evaluación extemporánea por reposo médico')
            ->and($hist[1]['valor_anterior']['nota_numerica'])->toBe(11)
            ->and($hist[1]['valor_nuevo']['nota_numerica'])->toBe(15);

        // Profesor ajeno no puede ver el historial de esta sección (403)
        comoUsuario($ctx['otroProfesor'])
            ->getJson(route('notas.secciones.historial', $ctx['seccion']->id))
            ->assertForbidden();

        // Quien solo tiene notas.nota.show ve el historial
        comoUsuario(usuarioCon(Permission::NotasNotaShow))
            ->getJson(route('notas.secciones.historial', $ctx['seccion']->id))
            ->assertOk()
            ->assertJsonCount(2, 'data');
    });
});
