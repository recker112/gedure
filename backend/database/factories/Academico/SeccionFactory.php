<?php

namespace Database\Factories\Academico;

use App\Models\Academico\Grado;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Seccion>
 */
class SeccionFactory extends Factory
{
    protected $model = Seccion::class;

    private static int $secuencia = 1;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        $n = self::$secuencia++;

        return [
            'periodo_escolar_id' => PeriodoEscolar::factory(),
            'grado_id' => Grado::factory(),
            'letra' => 'A',
            'codigo' => "SEC-{$n}",
            'capacidad' => 35,
            'docente_guia_id' => null,
            'activa' => true,
        ];
    }

    public function inactiva(): static
    {
        return $this->state(fn () => ['activa' => false]);
    }
}
