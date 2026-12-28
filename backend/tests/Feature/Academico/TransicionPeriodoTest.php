<?php

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Role;
use App\Enums\Usuarios\EstadoEstudiante;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Materia;
use App\Models\Academico\MateriaPendiente;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use App\Models\Usuarios\Estudiante;

/**
 * Transición de periodo escolar (`GET/POST /api/v1/academico/periodos/{id}/transicion`,
 * docs/fases/fase-2-academico.md §4.1 y §6).
 */
describe('permisos y validaciones de periodo', function () {
    test('sin academico.periodo.update responden 403', function (string $metodo) {
        $p1 = PeriodoEscolar::factory()->activo()->create();
        $p2 = PeriodoEscolar::factory()->create();

        comoUsuario(usuarioCon(Role::Profesor))
            ->json($metodo, "/api/v1/academico/periodos/{$p1->id}/transicion", [
                'periodo_destino_id' => $p2->id,
                'decisiones' => [],
            ])
            ->assertForbidden();
    })->with(['GET', 'POST']);

    test('rechaza mismo periodo o periodo destino cerrado (422)', function () {
        $admin = usuarioCon(Role::Admin);
        $p1 = PeriodoEscolar::factory()->activo()->create();
        $cerrado = PeriodoEscolar::factory()->cerrado()->create();

        comoUsuario($admin)
            ->getJson(route('academico.periodos.transicion.preview', [$p1->id, 'periodo_destino_id' => $p1->id]))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.transicion_mismo_periodo'));

        comoUsuario($admin)
            ->getJson(route('academico.periodos.transicion.preview', [$p1->id, 'periodo_destino_id' => $cerrado->id]))
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.transicion_destino_cerrado'));
    });

    test('rechaza ejecutar transición si el periodo origen tiene lapsos sin cerrar (422)', function () {
        $admin = usuarioCon(Role::Admin);
        $origen = PeriodoEscolar::factory()->activo()->conLapsos()->create();
        $destino = PeriodoEscolar::factory()->create();

        $plan = PlanEstudio::factory()->conGradosPlantilla()->create();
        $grado = $plan->grados()->where('orden', 1)->firstOrFail();
        $secOrigen = Seccion::factory()->create(['periodo_escolar_id' => $origen->id, 'grado_id' => $grado->id, 'letra' => 'A']);
        $insc = Inscripcion::factory()->enSeccion($secOrigen)->create();

        comoUsuario($admin)
            ->postJson(route('academico.periodos.transicion.ejecutar', $origen->id), [
                'periodo_destino_id' => $destino->id,
                'decisiones' => [
                    ['inscripcion_id' => $insc->id, 'resultado' => 'egresada'],
                ],
            ])
            ->assertUnprocessable()
            ->assertJsonPath('msg', __('academico.transicion_requiere_lapsos_cerrados'));
    });
});

describe('previsualización y ejecución de transición de periodo', function () {
    test('previsualiza promoción orden+1, 6.º grado a elegir_plan y 6.º año a egresada', function () {
        $admin = usuarioCon(Role::Admin);
        $origen = PeriodoEscolar::factory()->activo()->create(['nombre' => '2025-2026']);
        $destino = PeriodoEscolar::factory()->create(['nombre' => '2026-2027']);

        $primaria = PlanEstudio::factory()->primaria()->conGradosPlantilla()->create(['nombre' => 'Educación Primaria']);
        $telematica = PlanEstudio::factory()->conGradosPlantilla()->create(['nombre' => 'Telemática']);

        $g6Prim = $primaria->grados()->where('orden', 6)->firstOrFail();
        $g1Tel = $telematica->grados()->where('orden', 1)->firstOrFail();
        $g2Tel = $telematica->grados()->where('orden', 2)->firstOrFail();
        $g6Tel = $telematica->grados()->where('orden', 6)->firstOrFail();

        $mat = Materia::factory()->create(['codigo' => 'MAT', 'nombre' => 'Matemática']);
        PensumMateria::factory()->create(['grado_id' => $g1Tel->id, 'materia_id' => $mat->id]);

        // Secciones origen
        $sec6PrimOrigen = Seccion::factory()->create(['periodo_escolar_id' => $origen->id, 'grado_id' => $g6Prim->id, 'letra' => 'A']);
        $sec1TelOrigen = Seccion::factory()->create(['periodo_escolar_id' => $origen->id, 'grado_id' => $g1Tel->id, 'letra' => 'A']);
        $sec6TelOrigen = Seccion::factory()->create(['periodo_escolar_id' => $origen->id, 'grado_id' => $g6Tel->id, 'letra' => 'A']);

        // Secciones destino
        $sec1TelDestino = Seccion::factory()->create(['periodo_escolar_id' => $destino->id, 'grado_id' => $g1Tel->id, 'letra' => 'A']);
        $sec2TelDestino = Seccion::factory()->create(['periodo_escolar_id' => $destino->id, 'grado_id' => $g2Tel->id, 'letra' => 'A']);

        Inscripcion::factory()->enSeccion($sec6PrimOrigen)->create();
        Inscripcion::factory()->enSeccion($sec1TelOrigen)->create();
        Inscripcion::factory()->enSeccion($sec6TelOrigen)->create();

        $res = comoUsuario($admin)
            ->getJson(route('academico.periodos.transicion.preview', [$origen->id, 'periodo_destino_id' => $destino->id]))
            ->assertOk()
            ->assertJsonPath('data.resumen.total_activas', 3)
            ->assertJsonPath('data.resumen.a_promover', 1)
            ->assertJsonPath('data.resumen.a_elegir_plan', 1)
            ->assertJsonPath('data.resumen.a_egresar', 1);

        $porSeccion = collect($res->json('data.secciones_origen'))->keyBy('seccion_id');

        expect($porSeccion[$sec6PrimOrigen->id]['accion_sugerida'])->toBe('elegir_plan')
            ->and($porSeccion[$sec6PrimOrigen->id]['permite_materias_pendientes'])->toBeFalse()
            ->and($porSeccion[$sec1TelOrigen->id]['accion_sugerida'])->toBe('promovida')
            ->and($porSeccion[$sec1TelOrigen->id]['inscripciones'][0]['seccion_destino_sugerida_id'])->toBe($sec2TelDestino->id)
            ->and($porSeccion[$sec1TelOrigen->id]['inscripciones'][0]['seccion_repitiente_sugerida_id'])->toBe($sec1TelDestino->id)
            ->and($porSeccion[$sec1TelOrigen->id]['pensum_origen'])->toHaveCount(1)
            ->and($porSeccion[$sec6TelOrigen->id]['accion_sugerida'])->toBe('egresada');
    });

    test('ejecuta promoción, paso Primaria->mención, repitiente, egreso, retiro, pendientes (>2 avisa) e idempotencia', function () {
        $admin = usuarioCon(Role::Admin);
        $origen = PeriodoEscolar::factory()->activo()->conLapsos()->create(['nombre' => '2025-2026']);
        $origen->lapsos()->update(['estado' => EstadoLapso::Cerrado->value, 'carga_abierta' => false]);
        $destino = PeriodoEscolar::factory()->create(['nombre' => '2026-2027']);

        $primaria = PlanEstudio::factory()->primaria()->conGradosPlantilla()->create(['nombre' => 'Primaria']);
        $telematica = PlanEstudio::factory()->conGradosPlantilla()->create(['nombre' => 'Telemática']);

        $g6Prim = $primaria->grados()->where('orden', 6)->firstOrFail();
        $g1Tel = $telematica->grados()->where('orden', 1)->firstOrFail();
        $g2Tel = $telematica->grados()->where('orden', 2)->firstOrFail();
        $g6Tel = $telematica->grados()->where('orden', 6)->firstOrFail();

        $m1 = Materia::factory()->create();
        $m2 = Materia::factory()->create();
        $m3 = Materia::factory()->create();

        // Secciones origen
        $sec6Prim = Seccion::factory()->create(['periodo_escolar_id' => $origen->id, 'grado_id' => $g6Prim->id, 'letra' => 'A']);
        $sec1Tel = Seccion::factory()->create(['periodo_escolar_id' => $origen->id, 'grado_id' => $g1Tel->id, 'letra' => 'A']);
        $sec6Tel = Seccion::factory()->create(['periodo_escolar_id' => $origen->id, 'grado_id' => $g6Tel->id, 'letra' => 'A']);

        // Secciones destino
        $sec1TelDest = Seccion::factory()->create(['periodo_escolar_id' => $destino->id, 'grado_id' => $g1Tel->id, 'letra' => 'A']);
        $sec2TelDest = Seccion::factory()->create(['periodo_escolar_id' => $destino->id, 'grado_id' => $g2Tel->id, 'letra' => 'A']);

        $estPrim = Estudiante::factory()->create(['nombres' => 'Sofía', 'apellidos' => 'Primaria']);
        $estProm = Estudiante::factory()->create(['nombres' => 'Mateo', 'apellidos' => 'Promovido']);
        $estRep = Estudiante::factory()->create(['nombres' => 'Lucas', 'apellidos' => 'Repitiente']);
        $estEgr = Estudiante::factory()->create(['nombres' => 'Valeria', 'apellidos' => 'Egresada']);
        $estRet = Estudiante::factory()->create(['nombres' => 'Carlos', 'apellidos' => 'Retirado']);

        $insPrim = Inscripcion::factory()->enSeccion($sec6Prim)->create(['estudiante_id' => $estPrim->id]);
        $insProm = Inscripcion::factory()->enSeccion($sec1Tel)->create(['estudiante_id' => $estProm->id]);
        $insRep = Inscripcion::factory()->enSeccion($sec1Tel)->create(['estudiante_id' => $estRep->id]);
        $insEgr = Inscripcion::factory()->enSeccion($sec6Tel)->create(['estudiante_id' => $estEgr->id]);
        $insRet = Inscripcion::factory()->enSeccion($sec1Tel)->create(['estudiante_id' => $estRet->id]);

        // Primero probamos que materias pendientes en Primaria falla por fila sin tumbar las demás
        $payload = [
            'periodo_destino_id' => $destino->id,
            'decisiones' => [
                [
                    'inscripcion_id' => $insPrim->id,
                    'resultado' => 'promovida',
                    'seccion_destino_id' => $sec1TelDest->id,
                    'materias_pendientes' => [$m1->id], // Primaria no admite pendientes → failed
                ],
                [
                    'inscripcion_id' => $insProm->id,
                    'resultado' => 'promovida',
                    'seccion_destino_id' => $sec2TelDest->id,
                    'materias_pendientes' => [$m1->id, $m2->id, $m3->id], // >2 → procesa + advertencia
                ],
                [
                    'inscripcion_id' => $insRep->id,
                    'resultado' => 'repitiente',
                    'seccion_destino_id' => $sec1TelDest->id,
                ],
                [
                    'inscripcion_id' => $insEgr->id,
                    'resultado' => 'egresada',
                ],
                [
                    'inscripcion_id' => $insRet->id,
                    'resultado' => 'retirada',
                ],
            ],
        ];

        $res = comoUsuario($admin)
            ->postJson(route('academico.periodos.transicion.ejecutar', $origen->id), $payload)
            ->assertOk()
            ->assertJsonCount(4, 'data.processed')
            ->assertJsonCount(0, 'data.skipped')
            ->assertJsonCount(1, 'data.failed')
            ->assertJsonCount(1, 'data.advertencias');

        expect($res->json('data.failed.0.inscripcion_id'))->toBe($insPrim->id)
            ->and($insProm->fresh()->estado)->toBe(EstadoInscripcion::Promovida)
            ->and($insRep->fresh()->estado)->toBe(EstadoInscripcion::Repitiente)
            ->and($insEgr->fresh()->estado)->toBe(EstadoInscripcion::Egresada)
            ->and($estEgr->fresh()->estado)->toBe(EstadoEstudiante::Egresado)
            ->and($insRet->fresh()->estado)->toBe(EstadoInscripcion::Retirada)
            ->and($insRet->fresh()->retirado_at)->not->toBeNull();

        // El promovido tiene inscripción en destino con las 3 materias pendientes ligadas al grado de origen
        $nuevaProm = Inscripcion::where('periodo_escolar_id', $destino->id)->where('estudiante_id', $estProm->id)->firstOrFail();
        expect($nuevaProm->seccion_id)->toBe($sec2TelDest->id)
            ->and(MateriaPendiente::where('inscripcion_id', $nuevaProm->id)->where('grado_origen_id', $g1Tel->id)->count())->toBe(3);

        // Reintentar con el estudiante de Primaria corregido + una ya procesada (idempotencia)
        comoUsuario($admin)
            ->postJson(route('academico.periodos.transicion.ejecutar', $origen->id), [
                'periodo_destino_id' => $destino->id,
                'decisiones' => [
                    [
                        'inscripcion_id' => $insPrim->id,
                        'resultado' => 'promovida',
                        'seccion_destino_id' => $sec1TelDest->id,
                    ],
                    [
                        'inscripcion_id' => $insProm->id,
                        'resultado' => 'promovida',
                        'seccion_destino_id' => $sec2TelDest->id,
                    ],
                ],
            ])
            ->assertOk()
            ->assertJsonCount(1, 'data.processed')
            ->assertJsonCount(1, 'data.skipped')
            ->assertJsonCount(0, 'data.failed');

        expect($insPrim->fresh()->estado)->toBe(EstadoInscripcion::Promovida)
            ->and(Inscripcion::where('periodo_escolar_id', $destino->id)->where('estudiante_id', $estPrim->id)->first()?->seccion_id)->toBe($sec1TelDest->id)
            ->and(Inscripcion::where('periodo_escolar_id', $destino->id)->where('estudiante_id', $estProm->id)->count())->toBe(1);
    });
});
