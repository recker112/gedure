<?php

namespace Database\Factories\Academico;

use App\Models\Academico\Asignacion;
use App\Models\Academico\Materia;
use App\Models\Academico\Seccion;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Asignacion>
 */
class AsignacionFactory extends Factory
{
    protected $model = Asignacion::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'seccion_id' => Seccion::factory(),
            'materia_id' => Materia::factory(),
            'profesor_id' => User::factory(),
        ];
    }
}
