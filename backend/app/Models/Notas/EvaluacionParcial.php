<?php

namespace App\Models\Notas;

use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\Seccion;
use App\Models\User;
use Database\Factories\Notas\EvaluacionParcialFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Evaluación parcial opcional del cuaderno de un profesor dentro de un lapso
 * (`evaluaciones_parciales`, docs/fases/fase-3-notas.md §2.2).
 */
#[Table('evaluaciones_parciales')]
#[Fillable([
    'seccion_id',
    'materia_id',
    'lapso_id',
    'titulo',
    'fecha',
    'porcentaje',
    'orden',
    'creada_por',
])]
class EvaluacionParcial extends Model
{
    /** @use HasFactory<EvaluacionParcialFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'fecha' => 'date',
            'porcentaje' => 'integer',
            'orden' => 'integer',
        ];
    }

    /** @return BelongsTo<Seccion, $this> */
    public function seccion(): BelongsTo
    {
        return $this->belongsTo(Seccion::class, 'seccion_id');
    }

    /** @return BelongsTo<Materia, $this> */
    public function materia(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'materia_id');
    }

    /** @return BelongsTo<Lapso, $this> */
    public function lapso(): BelongsTo
    {
        return $this->belongsTo(Lapso::class, 'lapso_id');
    }

    /** @return BelongsTo<User, $this> */
    public function creadaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creada_por')->withTrashed();
    }

    /** @return HasMany<CalificacionParcial, $this> */
    public function calificaciones(): HasMany
    {
        return $this->hasMany(CalificacionParcial::class, 'evaluacion_parcial_id');
    }
}
