<?php

namespace Database\Factories\Notas;

use App\Enums\Notas\NotaLiteral;
use App\Enums\Notas\OrigenNota;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Notas\NotaLapso;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<NotaLapso>
 */
class NotaLapsoFactory extends Factory
{
    protected $model = NotaLapso::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'inscripcion_id' => Inscripcion::factory(),
            'materia_id' => Materia::factory(),
            'lapso_id' => Lapso::factory(),
            'nota_numerica' => fake()->numberBetween(10, 20),
            'nota_literal' => null,
            'descripcion' => null,
            'origen' => OrigenNota::Directa,
            'cargada_por' => User::factory(),
        ];
    }

    public function literal(NotaLiteral $literal = NotaLiteral::A, ?string $descripcion = null): static
    {
        return $this->state(fn () => [
            'nota_numerica' => null,
            'nota_literal' => $literal,
            'descripcion' => $descripcion ?? 'Alcanzó todas las competencias previstas en el lapso.',
        ]);
    }
}
