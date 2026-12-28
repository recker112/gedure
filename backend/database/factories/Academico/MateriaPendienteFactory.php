<?php

namespace Database\Factories\Academico;

use App\Enums\Academico\EstadoMateriaPendiente;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Materia;
use App\Models\Academico\MateriaPendiente;
use App\Models\Usuarios\Estudiante;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MateriaPendiente>
 */
class MateriaPendienteFactory extends Factory
{
    protected $model = MateriaPendiente::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'inscripcion_id' => Inscripcion::factory(),
            'estudiante_id' => Estudiante::factory(),
            'materia_id' => Materia::factory(),
            'grado_origen_id' => Grado::factory(),
            'estado' => EstadoMateriaPendiente::Pendiente,
            'resuelta_at' => null,
            'observaciones' => null,
        ];
    }
}
