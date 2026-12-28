<?php

namespace Database\Factories\Academico;

use App\Enums\Academico\EstadoInscripcion;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Usuarios\Estudiante;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Inscripcion>
 */
class InscripcionFactory extends Factory
{
    protected $model = Inscripcion::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'periodo_escolar_id' => PeriodoEscolar::factory(),
            'seccion_id' => Seccion::factory(),
            'estudiante_id' => Estudiante::factory(),
            'numero_lista' => null,
            'estado' => EstadoInscripcion::Activa,
            'fecha_inscripcion' => now(config('app.school_timezone'))->toDateString(),
            'inscrito_por' => null,
            'retirado_at' => null,
            'observaciones' => null,
        ];
    }

    public function enSeccion(Seccion $seccion): static
    {
        return $this->state(fn () => [
            'periodo_escolar_id' => $seccion->periodo_escolar_id,
            'seccion_id' => $seccion->id,
        ]);
    }
}
