<?php

namespace Database\Factories\Academico;

use App\Enums\Academico\EstadoLapso;
use App\Models\Academico\Lapso;
use App\Models\Academico\PeriodoEscolar;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Lapso>
 */
class LapsoFactory extends Factory
{
    protected $model = Lapso::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'periodo_escolar_id' => PeriodoEscolar::factory(),
            'numero' => 1,
            'nombre' => Lapso::NOMBRES_DEFECTO[1],
            'fecha_inicio' => '2026-09-15',
            'fecha_fin' => '2026-12-15',
            'estado' => EstadoLapso::Pendiente,
            'carga_abierta' => false,
            'activado_at' => null,
            'cerrado_at' => null,
            'cerrado_por' => null,
        ];
    }

    public function activo(bool $cargaAbierta = false): static
    {
        return $this->state(fn () => [
            'estado' => EstadoLapso::Activo,
            'carga_abierta' => $cargaAbierta,
            'activado_at' => now(),
        ]);
    }

    public function cerrado(?int $cerradoPor = null): static
    {
        return $this->state(fn () => [
            'estado' => EstadoLapso::Cerrado,
            'carga_abierta' => false,
            'activado_at' => now()->subMonths(3),
            'cerrado_at' => now(),
            'cerrado_por' => $cerradoPor,
        ]);
    }
}
