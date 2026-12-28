<?php

namespace Database\Factories\Notas;

use App\Models\Academico\Inscripcion;
use App\Models\Notas\CalificacionParcial;
use App\Models\Notas\EvaluacionParcial;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CalificacionParcial>
 */
class CalificacionParcialFactory extends Factory
{
    protected $model = CalificacionParcial::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'evaluacion_parcial_id' => EvaluacionParcial::factory(),
            'inscripcion_id' => Inscripcion::factory(),
            'nota_numerica' => fake()->numberBetween(10, 20),
            'observacion' => null,
            'cargada_por' => User::factory(),
        ];
    }
}
