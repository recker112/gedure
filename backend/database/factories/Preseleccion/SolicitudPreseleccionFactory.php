<?php

namespace Database\Factories\Preseleccion;

use App\Enums\Preseleccion\EstadoSolicitud;
use App\Enums\Usuarios\Nacionalidad;
use App\Enums\Usuarios\Parentesco;
use App\Enums\Usuarios\Sexo;
use App\Models\Academico\Grado;
use App\Models\Preseleccion\Convocatoria;
use App\Models\Preseleccion\SolicitudPreseleccion;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SolicitudPreseleccion>
 */
class SolicitudPreseleccionFactory extends Factory
{
    protected $model = SolicitudPreseleccion::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        $anio = now()->year;
        $num = fake()->unique()->numberBetween(1, 9999);

        return [
            'codigo' => sprintf('PRE-%d-%04d', $anio, $num),
            'convocatoria_id' => Convocatoria::factory(),
            'grado_id' => Grado::factory(),
            'aspirante_nacionalidad' => Nacionalidad::Venezolana,
            'aspirante_cedula' => (string) fake()->unique()->numberBetween(30000000, 39999999),
            'aspirante_nombres' => fake()->firstName(),
            'aspirante_apellidos' => fake()->lastName(),
            'aspirante_fecha_nacimiento' => fake()->dateTimeBetween('-15 years', '-6 years')->format('Y-m-d'),
            'aspirante_sexo' => fake()->randomElement([Sexo::Masculino, Sexo::Femenino]),
            'aspirante_estado_nacimiento' => 'Aragua',
            'aspirante_lugar_nacimiento' => 'Turmero',
            'aspirante_direccion' => 'Calle Bolívar, sector Centro, casa 12',
            'plantel_procedencia' => 'U.E. Ejemplo',
            'ultimo_grado_cursado' => '6.º Grado',
            'representante_cedula' => (string) fake()->unique()->numberBetween(10000000, 29999999),
            'representante_nombre' => fake()->name(),
            'representante_email' => fake()->unique()->safeEmail(),
            'representante_telefono' => '0412-'.fake()->numerify('#######'),
            'representante_sexo' => fake()->randomElement([Sexo::Masculino, Sexo::Femenino]),
            'representante_direccion' => 'Calle Bolívar, sector Centro, casa 12',
            'parentesco' => Parentesco::Madre,
            'estado' => EstadoSolicitud::Pendiente,
        ];
    }

    public function citada(): static
    {
        return $this->state(fn () => [
            'estado' => EstadoSolicitud::Citado,
            'cita_at' => now()->addDays(5)->setTime(9, 0),
            'cita_lugar' => 'Dirección del plantel',
            'cita_notas' => 'Traer partida de nacimiento original y copia.',
            'mensaje_representante' => 'Tu entrevista fue programada.',
        ]);
    }
}
