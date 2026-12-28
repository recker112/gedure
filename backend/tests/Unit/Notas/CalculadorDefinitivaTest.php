<?php

use App\Enums\Notas\NotaLiteral;
use App\Services\Notas\CalculadorDefinitiva;

describe('CalculadorDefinitiva (reglas MPPE)', function () {
    test('redondea el promedio de 3 lapsos con >= 0,5 hacia arriba y mínima aprobatoria 10', function () {
        // (9 + 10 + 10) / 3 = 9.67 -> 10 (aprobada)
        $res1 = CalculadorDefinitiva::definitivaNumerica([9, 10, 10]);
        expect($res1)->toBe([
            'promedio_raw' => 9.67,
            'promedio_final' => 10,
            'definitiva' => 10,
            'aprobada' => true,
            'con_revision' => false,
            'completa' => true,
        ]);

        // (9 + 9 + 10) / 3 = 9.33 -> 9 (reprobada)
        $res2 = CalculadorDefinitiva::definitivaNumerica([9, 9, 10]);
        expect($res2['promedio_final'])->toBe(9)
            ->and($res2['definitiva'])->toBe(9)
            ->and($res2['aprobada'])->toBeFalse();

        // 14.5 exacto sube a 15
        expect(CalculadorDefinitiva::redondearMp(14.5))->toBe(15)
            ->and(CalculadorDefinitiva::redondearMp(9.5))->toBe(10)
            ->and(CalculadorDefinitiva::redondearMp(9.49))->toBe(9);
    });

    test('sin los 3 lapsos completos devuelve null en promedio y definitiva', function () {
        $res = CalculadorDefinitiva::definitivaNumerica([15, 16, null]);
        expect($res['completa'])->toBeFalse()
            ->and($res['promedio_raw'])->toBeNull()
            ->and($res['promedio_final'])->toBeNull()
            ->and($res['definitiva'])->toBeNull()
            ->and($res['aprobada'])->toBeNull();
    });

    test('la revisión (1.ª o 2.ª forma) sustituye la definitiva conservando el promedio original', function () {
        $forma1 = CalculadorDefinitiva::definitivaNumerica([8, 9, 8], revisionForma1: 12);
        expect($forma1['promedio_final'])->toBe(8)
            ->and($forma1['definitiva'])->toBe(12)
            ->and($forma1['aprobada'])->toBeTrue()
            ->and($forma1['con_revision'])->toBeTrue();

        $forma2 = CalculadorDefinitiva::definitivaNumerica([8, 9, 8], revisionForma1: 7, revisionForma2: 11);
        expect($forma2['promedio_final'])->toBe(8)
            ->and($forma2['definitiva'])->toBe(11)
            ->and($forma2['aprobada'])->toBeTrue()
            ->and($forma2['con_revision'])->toBeTrue();
    });

    test('calcula la nota de lapso ponderada desde el cuaderno de evaluaciones (suma 100%)', function () {
        // 20%*15 + 30%*18 + 50%*13 = 3 + 5.4 + 6.5 = 14.9 -> 15
        $nota = CalculadorDefinitiva::definitivaDesdeParciales([
            ['porcentaje' => 20, 'nota' => 15],
            ['porcentaje' => 30, 'nota' => 18],
            ['porcentaje' => 50, 'nota' => 13],
        ]);
        expect($nota)->toBe(15);

        // Si los porcentajes no suman 100 devuelve null
        expect(CalculadorDefinitiva::definitivaDesdeParciales([
            ['porcentaje' => 40, 'nota' => 15],
            ['porcentaje' => 40, 'nota' => 15],
        ]))->toBeNull();

        // Con una evaluación vacía: null si no se trata como 0; 1 mínimo si todas son 0
        expect(CalculadorDefinitiva::definitivaDesdeParciales([
            ['porcentaje' => 50, 'nota' => 16],
            ['porcentaje' => 50, 'nota' => null],
        ]))->toBeNull();

        expect(CalculadorDefinitiva::definitivaDesdeParciales([
            ['porcentaje' => 50, 'nota' => 16],
            ['porcentaje' => 50, 'nota' => null],
        ], tratarVaciasComoCero: true))->toBe(8);

        expect(CalculadorDefinitiva::definitivaDesdeParciales([
            ['porcentaje' => 100, 'nota' => 0],
        ]))->toBe(1);
    });

    test('sugiere el literal anual de Primaria a partir de los literales de los lapsos', function () {
        expect(CalculadorDefinitiva::literalSugerido([NotaLiteral::A, NotaLiteral::B, NotaLiteral::A]))
            ->toBe(NotaLiteral::A)
            ->and(CalculadorDefinitiva::literalSugerido([NotaLiteral::B, NotaLiteral::C, NotaLiteral::C]))
            ->toBe(NotaLiteral::C)
            ->and(CalculadorDefinitiva::literalSugerido([null, null, null]))
            ->toBeNull();
    });
});
