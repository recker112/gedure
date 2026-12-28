<?php

namespace App\Models\Notas;

use App\Enums\Notas\NotaLiteral;
use App\Models\Academico\Inscripcion;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Calificación final anual de Educación Primaria confirmada por el docente guía
 * o la administración (`calificaciones_finales_primaria`, docs/fases/fase-3-notas.md §2.6).
 */
#[Table('calificaciones_finales_primaria')]
#[Fillable([
    'inscripcion_id',
    'nota_literal',
    'apreciacion_final',
    'confirmada_por',
    'confirmada_at',
])]
class CalificacionFinalPrimaria extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'nota_literal' => NotaLiteral::class,
            'confirmada_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Inscripcion, $this> */
    public function inscripcion(): BelongsTo
    {
        return $this->belongsTo(Inscripcion::class, 'inscripcion_id');
    }

    /** @return BelongsTo<User, $this> */
    public function confirmadaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'confirmada_por')->withTrashed();
    }

    /** @return array{nota_literal: string|null, apreciacion_final: string} */
    public function snapshot(): array
    {
        return [
            'nota_literal' => $this->nota_literal?->value,
            'apreciacion_final' => $this->apreciacion_final,
        ];
    }
}
