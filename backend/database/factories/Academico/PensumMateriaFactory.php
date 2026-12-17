<?php

namespace Database\Factories\Academico;

use App\Models\Academico\Grado;
use App\Models\Academico\Materia;
use App\Models\Academico\PensumMateria;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PensumMateria>
 */
class PensumMateriaFactory extends Factory
{
    protected $model = PensumMateria::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'grado_id' => Grado::factory(),
            'materia_id' => Materia::factory(),
            'orden' => 1,
            'horas_semanales' => 4,
            'obligatoria' => true,
        ];
    }
}
