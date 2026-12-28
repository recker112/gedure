<?php

namespace Database\Factories\Academico;

use App\Models\Academico\Grado;
use App\Models\Academico\PlanEstudio;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Grado>
 */
class GradoFactory extends Factory
{
    protected $model = Grado::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'plan_estudio_id' => PlanEstudio::factory(),
            'orden' => 1,
            'nombre' => '1.er Año',
            'nombre_corto' => '1A',
            'es_egreso' => false,
        ];
    }

    public function egreso(): static
    {
        return $this->state(fn () => ['es_egreso' => true]);
    }
}
