<?php

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\NivelEducativo;
use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Academico\PlanEstudio;
use App\Models\Finanzas\ConceptoCobro;

describe('permisos', function () {
    test('sin permisos de conceptos responde 403', function () {
        $rep = usuarioCon(Role::Representante);

        comoUsuario($rep)->getJson(route('finanzas.conceptos.index'))->assertForbidden();
        comoUsuario($rep)->postJson(route('finanzas.conceptos.store'), [])->assertForbidden();
        comoUsuario($rep)->putJson(route('finanzas.conceptos.update', 1), [])->assertForbidden();
    });

    test('quien tiene finanzas.deuda.show puede listar pero no crear ni editar', function () {
        $lector = usuarioCon(Permission::FinanzasDeudaShow);

        comoUsuario($lector)->getJson(route('finanzas.conceptos.index'))->assertOk();
        comoUsuario($lector)->postJson(route('finanzas.conceptos.store'), [])->assertForbidden();
        comoUsuario($lector)->putJson(route('finanzas.conceptos.update', 1), [])->assertForbidden();
    });
});

describe('CRUD de conceptos de cobro', function () {
    test('crea, filtra, actualiza y alterna activo de conceptos', function () {
        $plan = PlanEstudio::create([
            'nombre' => 'Informática',
            'codigo_ministerio' => '31059',
            'nivel' => NivelEducativo::MediaTecnica,
            'escala' => EscalaEvaluacion::Numerica,
        ]);

        $admin = usuarioCon(Permission::FinanzasConceptoUpdate);

        $id = comoUsuario($admin)
            ->postJson(route('finanzas.conceptos.store'), [
                'nombre' => 'Mensualidad Informática',
                'tipo' => 'mensualidad',
                'moneda' => 'USD',
                'monto' => '25,5',
                'aplica_becados' => false,
                'plan_estudio_id' => $plan->id,
            ])
            ->assertCreated()
            ->assertJsonPath('data.monto_centavos', 2550)
            ->assertJsonPath('data.monto', '25.50')
            ->assertJsonPath('data.nivel', NivelEducativo::MediaTecnica->value)
            ->assertJsonPath('data.aplica_becados', false)
            ->assertJsonPath('data.activo', true)
            ->json('data.id');

        comoUsuario($admin)
            ->postJson(route('finanzas.conceptos.store'), [
                'nombre' => 'Inscripción Primaria',
                'tipo' => 'inscripcion',
                'moneda' => 'USD',
                'monto' => '30',
                'aplica_becados' => true,
                'nivel' => NivelEducativo::Primaria->value,
            ])
            ->assertCreated();

        comoUsuario($admin)
            ->getJson(route('finanzas.conceptos.index', ['tipo' => 'mensualidad']))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $id);

        comoUsuario($admin)
            ->putJson(route('finanzas.conceptos.update', $id), [
                'monto' => '28.75',
                'activo' => false,
            ])
            ->assertOk()
            ->assertJsonPath('data.monto_centavos', 2875)
            ->assertJsonPath('data.monto', '28.75')
            ->assertJsonPath('data.activo', false);

        comoUsuario($admin)
            ->getJson(route('finanzas.conceptos.index', ['activo' => 'true']))
            ->assertOk()
            ->assertJsonCount(1, 'data');
    });

    test('rechaza nivel incompatible con el plan de estudio y monto cero o negativo', function () {
        $planPrimaria = PlanEstudio::create([
            'nombre' => 'Educación Primaria',
            'codigo_ministerio' => '11000',
            'nivel' => NivelEducativo::Primaria,
            'escala' => EscalaEvaluacion::Literal,
        ]);

        $admin = usuarioCon(Permission::FinanzasConceptoUpdate);

        comoUsuario($admin)
            ->postJson(route('finanzas.conceptos.store'), [
                'nombre' => 'Inscripción errónea',
                'tipo' => 'inscripcion',
                'moneda' => 'USD',
                'monto' => '20',
                'nivel' => NivelEducativo::MediaTecnica->value,
                'plan_estudio_id' => $planPrimaria->id,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nivel']);

        comoUsuario($admin)
            ->postJson(route('finanzas.conceptos.store'), [
                'nombre' => 'Gratis',
                'tipo' => 'otro',
                'moneda' => 'USD',
                'monto' => '0',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['monto']);

        expect(ConceptoCobro::count())->toBe(0);
    });

    test('devuelve 404 al actualizar un concepto inexistente', function () {
        comoUsuario(usuarioCon(Permission::FinanzasConceptoUpdate))
            ->putJson(route('finanzas.conceptos.update', 99999), ['nombre' => 'No existe'])
            ->assertNotFound();
    });
});
