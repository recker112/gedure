<?php

namespace App\Models\Notas;

use App\Models\Academico\Inscripcion;
use App\Models\User;
use Database\Factories\Notas\CalificacionParcialFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Calificación parcial de un estudiante en una evaluación del cuaderno opcional
 * (`calificaciones_parciales`, docs/fases/fase-3-notas.md §2.3).
 */
#[Table('calificaciones_parciales')]
#[Fillable([
    'evaluacion_parcial_id',
    'inscripcion_id',
    'nota_numerica',
    'observacion',
    'cargada_por',
])]
class CalificacionParcial extends Model
{
    /** @use HasFactory<CalificacionParcialFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'nota_numerica' => 'float',
        ];
    }

    /** @return BelongsTo<EvaluacionParcial, $this> */
    public function evaluacion(): BelongsTo
    {
        return $this->belongsTo(EvaluacionParcial::class, 'evaluacion_parcial_id');
    }

    /** @return BelongsTo<Inscripcion, $this> */
    public function inscripcion(): BelongsTo
    {
        return $this->belongsTo(Inscripcion::class, 'inscripcion_id');
    }

    /** @return BelongsTo<User, $this> */
    public function cargadaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cargada_por')->withTrashed();
    }
}
