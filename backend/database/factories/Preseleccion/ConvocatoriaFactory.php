<?php

namespace Database\Factories\Preseleccion;

use App\Enums\Preseleccion\EstadoConvocatoria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Preseleccion\Convocatoria;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Convocatoria>
 */
class ConvocatoriaFactory extends Factory
{
    protected $model = Convocatoria::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'periodo_escolar_id' => PeriodoEscolar::factory(),
            'titulo' => 'Preselección de nuevos ingresos '.fake()->year(),
            'descripcion' => 'Proceso de postulación para el nuevo periodo escolar.',
            'instrucciones' => '- Consignar partida de nacimiento original y copia.',
            'estado' => EstadoConvocatoria::Borrador,
            'fecha_inicio' => null,
            'fecha_fin' => null,
            'creado_por' => User::factory(),
            'actualizado_por' => null,
        ];
    }

    public function abierta(): static
    {
        return $this->state(fn () => [
            'estado' => EstadoConvocatoria::Abierta,
        ]);
    }

    public function cerrada(): static
    {
        return $this->state(fn () => [
            'estado' => EstadoConvocatoria::Cerrada,
        ]);
    }
}
