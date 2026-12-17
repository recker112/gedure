<?php

namespace App\Models\Academico;

use App\Enums\Academico\EstadoLapso;
use App\Models\User;
use Database\Factories\Academico\LapsoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Lapso académico de un periodo escolar (`lapsos`,
 * docs/fases/fase-2-academico.md §2.2).
 *
 * Siempre hay 3 lapsos por periodo (`numero` 1, 2 y 3) y se activan en orden
 * estricto. `carga_abierta` solo puede ser `true` mientras `estado = activo`.
 */
#[Table('lapsos')]
#[Fillable([
    'periodo_escolar_id',
    'numero',
    'nombre',
    'fecha_inicio',
    'fecha_fin',
    'estado',
    'carga_abierta',
    'activado_at',
    'cerrado_at',
    'cerrado_por',
])]
class Lapso extends Model
{
    /** @use HasFactory<LapsoFactory> */
    use HasFactory;

    /** Nombres estándar de los 3 lapsos al crear un periodo. */
    public const NOMBRES_DEFECTO = [
        1 => '1.er Lapso',
        2 => '2.º Lapso',
        3 => '3.er Lapso',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'numero' => 'integer',
            'fecha_inicio' => 'date',
            'fecha_fin' => 'date',
            'estado' => EstadoLapso::class,
            'carga_abierta' => 'boolean',
            'activado_at' => 'datetime',
            'cerrado_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<PeriodoEscolar, $this> */
    public function periodoEscolar(): BelongsTo
    {
        return $this->belongsTo(PeriodoEscolar::class, 'periodo_escolar_id');
    }

    /** @return BelongsTo<User, $this> */
    public function cerradoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cerrado_por')->withTrashed();
    }
}
