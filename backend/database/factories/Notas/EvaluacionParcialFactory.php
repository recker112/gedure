<?php

namespace Database\Factories\Notas;

use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\Seccion;
use App\Models\Notas\EvaluacionParcial;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<EvaluacionParcial>
 */
class EvaluacionParcialFactory extends Factory
{
    protected $model = EvaluacionParcial::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'seccion_id' => Seccion::factory(),
            'materia_id' => Materia::factory(),
            'lapso_id' => Lapso::factory(),
            'titulo' => 'Evaluación '.fake()->numberBetween(1, 5),
            'fecha' => null,
            'porcentaje' => 25,
            'orden' => 1,
            'creada_por' => User::factory(),
        ];
    }
}
