<?php

namespace App\Models\Notas;

use App\Models\Academico\Inscripcion;
use App\Models\Academico\Materia;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Evaluación de revisión / recuperación al cierre del año escolar en Media Técnica
 * (`revisiones_finales`, docs/fases/fase-3-notas.md §2.4).
 */
#[Table('revisiones_finales')]
#[Fillable([
    'inscripcion_id',
    'materia_id',
    'forma',
    'nota_numerica',
    'fecha',
    'observaciones',
    'registrada_por',
])]
class RevisionFinal extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'forma' => 'integer',
            'nota_numerica' => 'integer',
            'fecha' => 'date',
        ];
    }

    /** @return BelongsTo<Inscripcion, $this> */
    public function inscripcion(): BelongsTo
    {
        return $this->belongsTo(Inscripcion::class, 'inscripcion_id');
    }

    /** @return BelongsTo<Materia, $this> */
    public function materia(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'materia_id');
    }

    /** @return BelongsTo<User, $this> */
    public function registradaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registrada_por')->withTrashed();
    }

    /** @return array{forma: int, nota_numerica: int, fecha: string|null, observaciones: string|null} */
    public function snapshot(): array
    {
        return [
            'forma' => $this->forma,
            'nota_numerica' => $this->nota_numerica,
            'fecha' => $this->fecha?->toDateString(),
            'observaciones' => $this->observaciones,
        ];
    }
}
