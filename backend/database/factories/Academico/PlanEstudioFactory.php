<?php

namespace Database\Factories\Academico;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\NivelEducativo;
use App\Models\Academico\Grado;
use App\Models\Academico\PlanEstudio;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PlanEstudio>
 */
class PlanEstudioFactory extends Factory
{
    protected $model = PlanEstudio::class;

    private static int $secuencia = 1;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        $n = self::$secuencia++;

        return [
            'nombre' => "Mención {$n}",
            'codigo_ministerio' => "MPPE-{$n}",
            'nivel' => NivelEducativo::MediaTecnica,
            'escala' => EscalaEvaluacion::Numerica,
            'activo' => true,
        ];
    }

    public function primaria(): static
    {
        return $this->state(fn () => [
            'nivel' => NivelEducativo::Primaria,
            'escala' => EscalaEvaluacion::Literal,
        ]);
    }

    public function inactivo(): static
    {
        return $this->state(fn () => ['activo' => false]);
    }

    /** Crea los 6 grados estándar del nivel tras crear el plan. */
    public function conGradosPlantilla(): static
    {
        return $this->afterCreating(function (PlanEstudio $plan) {
            foreach ($plan->nivel->gradosPlantilla() as $item) {
                Grado::factory()->for($plan, 'planEstudio')->create($item);
            }
        });
    }
}
