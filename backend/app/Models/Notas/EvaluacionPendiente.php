<?php

namespace App\Models\Notas;

use App\Models\Academico\MateriaPendiente;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Momento de evaluación (1..4) de una materia pendiente en Media Técnica
 * (`evaluaciones_pendientes`, docs/fases/fase-3-notas.md §2.5).
 */
#[Table('evaluaciones_pendientes')]
#[Fillable([
    'materia_pendiente_id',
    'momento',
    'nota_numerica',
    'fecha',
    'observaciones',
    'registrada_por',
])]
class EvaluacionPendiente extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'momento' => 'integer',
            'nota_numerica' => 'integer',
            'fecha' => 'date',
        ];
    }

    /** @return BelongsTo<MateriaPendiente, $this> */
    public function materiaPendiente(): BelongsTo
    {
        return $this->belongsTo(MateriaPendiente::class, 'materia_pendiente_id');
    }

    /** @return BelongsTo<User, $this> */
    public function registradaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registrada_por')->withTrashed();
    }

    /** @return array{momento: int, nota_numerica: int, fecha: string|null, observaciones: string|null} */
    public function snapshot(): array
    {
        return [
            'momento' => $this->momento,
            'nota_numerica' => $this->nota_numerica,
            'fecha' => $this->fecha?->toDateString(),
            'observaciones' => $this->observaciones,
        ];
    }
}
