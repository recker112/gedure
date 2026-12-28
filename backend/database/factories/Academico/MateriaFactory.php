<?php

namespace Database\Factories\Academico;

use App\Models\Academico\Materia;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Materia>
 */
class MateriaFactory extends Factory
{
    protected $model = Materia::class;

    private static int $secuencia = 1;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        $n = self::$secuencia++;

        return [
            'codigo' => "MAT{$n}",
            'nombre' => "Materia {$n}",
            'nombre_corto' => "Mat. {$n}",
            'area' => 'Ciencias',
            'es_pasantia' => false,
            'activa' => true,
        ];
    }

    public function pasantia(): static
    {
        return $this->state(fn () => ['es_pasantia' => true]);
    }

    public function inactiva(): static
    {
        return $this->state(fn () => ['activa' => false]);
    }
}
