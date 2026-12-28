<?php

namespace Database\Factories\Preseleccion;

use App\Models\Academico\Grado;
use App\Models\Preseleccion\Convocatoria;
use App\Models\Preseleccion\ConvocatoriaCupo;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ConvocatoriaCupo>
 */
class ConvocatoriaCupoFactory extends Factory
{
    protected $model = ConvocatoriaCupo::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'convocatoria_id' => Convocatoria::factory(),
            'grado_id' => Grado::factory(),
            'cupos' => 30,
            'activo' => true,
        ];
    }
}
