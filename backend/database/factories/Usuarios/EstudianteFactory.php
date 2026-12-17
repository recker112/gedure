<?php

namespace Database\Factories\Usuarios;

use App\Enums\Usuarios\EstadoEstudiante;
use App\Enums\Usuarios\Nacionalidad;
use App\Enums\Usuarios\Sexo;
use App\Models\Usuarios\Estudiante;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Estudiante>
 */
class EstudianteFactory extends Factory
{
    protected $model = Estudiante::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'cedula' => (string) fake()->unique()->numberBetween(30_000_000, 99_999_999),
            'nacionalidad' => Nacionalidad::Venezolana,
            'nombres' => fake()->firstName(),
            'apellidos' => fake()->lastName(),
            'fecha_nacimiento' => fake()->dateTimeBetween('-17 years', '-6 years')->format('Y-m-d'),
            'sexo' => fake()->randomElement([Sexo::Femenino, Sexo::Masculino]),
            'estado_nacimiento' => 'Aragua',
            'lugar_nacimiento' => 'Turmero',
            'lateralidad' => null,
            'direccion' => null,
            'sector' => null,
            'tipo_vivienda' => null,
            'zona' => null,
            'condicion_vivienda' => null,
            'becado' => null,
            'alojado' => null,
            'estado' => EstadoEstudiante::Activo,
            'observaciones' => null,
        ];
    }

    public function retirado(): static
    {
        return $this->state(fn () => ['estado' => EstadoEstudiante::Retirado]);
    }

    public function egresado(): static
    {
        return $this->state(fn () => ['estado' => EstadoEstudiante::Egresado]);
    }

    public function extranjero(): static
    {
        return $this->state(fn () => [
            'nacionalidad' => Nacionalidad::Extranjera,
            'cedula' => 'E'.fake()->unique()->numberBetween(80_000_000, 99_999_999),
            'estado_nacimiento' => null,
        ]);
    }
}
