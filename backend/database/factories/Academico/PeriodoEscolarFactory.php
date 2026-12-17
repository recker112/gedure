<?php

namespace Database\Factories\Academico;

use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Models\Academico\Lapso;
use App\Models\Academico\PeriodoEscolar;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PeriodoEscolar>
 */
class PeriodoEscolarFactory extends Factory
{
    protected $model = PeriodoEscolar::class;

    private static int $anioBase = 2025;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        $inicio = self::$anioBase++;
        $fin = $inicio + 1;

        return [
            'nombre' => "{$inicio}-{$fin}",
            'fecha_inicio' => "{$inicio}-09-15",
            'fecha_fin' => "{$fin}-07-15",
            'estado' => EstadoPeriodo::Borrador,
            'abierto_at' => null,
            'cerrado_at' => null,
            'cerrado_por' => null,
        ];
    }

    public function activo(): static
    {
        return $this->state(fn () => [
            'estado' => EstadoPeriodo::Activo,
            'abierto_at' => now(),
        ]);
    }

    public function cerrado(?int $cerradoPor = null): static
    {
        return $this->state(fn () => [
            'estado' => EstadoPeriodo::Cerrado,
            'abierto_at' => now()->subMonths(10),
            'cerrado_at' => now(),
            'cerrado_por' => $cerradoPor,
        ]);
    }

    /** Crea los 3 lapsos por defecto tras crear el periodo. */
    public function conLapsos(EstadoLapso $estado = EstadoLapso::Pendiente): static
    {
        return $this->afterCreating(function (PeriodoEscolar $periodo) use ($estado) {
            $inicio = $periodo->fecha_inicio->copy();
            $fin = $periodo->fecha_fin->copy();
            $diasTotales = (int) $inicio->diffInDays($fin) + 1;
            $base = intdiv($diasTotales, 3);
            $resto = $diasTotales % 3;
            $cursor = $inicio->copy();

            foreach (Lapso::NOMBRES_DEFECTO as $numero => $nombre) {
                $len = max(1, $base + (($numero - 1) < $resto ? 1 : 0));
                $lapsoInicio = $cursor->copy();
                $lapsoFin = $numero === 3 ? $fin->copy() : $cursor->copy()->addDays($len - 1);

                Lapso::factory()->for($periodo, 'periodoEscolar')->create([
                    'numero' => $numero,
                    'nombre' => $nombre,
                    'fecha_inicio' => $lapsoInicio->toDateString(),
                    'fecha_fin' => $lapsoFin->toDateString(),
                    'estado' => $estado,
                    'carga_abierta' => false,
                    'activado_at' => $estado !== EstadoLapso::Pendiente ? now()->subMonth() : null,
                    'cerrado_at' => $estado === EstadoLapso::Cerrado ? now() : null,
                ]);

                $cursor = $lapsoFin->copy()->addDay();
            }
        });
    }
}
