<?php

namespace App\Models\Academico;

use App\Enums\Academico\EstadoMateriaPendiente;
use App\Models\Notas\EvaluacionPendiente;
use App\Models\Usuarios\Estudiante;
use Database\Factories\Academico\MateriaPendienteFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Materia pendiente arrastrada por un estudiante en Media Técnica
 * (`materias_pendientes`, docs/fases/fase-2-academico.md §2.10).
 */
#[Table('materias_pendientes')]
#[Fillable([
    'inscripcion_id',
    'estudiante_id',
    'materia_id',
    'grado_origen_id',
    'estado',
    'resuelta_at',
    'observaciones',
])]
class MateriaPendiente extends Model
{
    /** @use HasFactory<MateriaPendienteFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'estado' => EstadoMateriaPendiente::class,
            'resuelta_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Inscripcion, $this> */
    public function inscripcion(): BelongsTo
    {
        return $this->belongsTo(Inscripcion::class, 'inscripcion_id');
    }

    /** @return BelongsTo<Estudiante, $this> */
    public function estudiante(): BelongsTo
    {
        return $this->belongsTo(Estudiante::class, 'estudiante_id');
    }

    /** @return BelongsTo<Materia, $this> */
    public function materia(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'materia_id');
    }

    /** @return BelongsTo<Grado, $this> */
    public function gradoOrigen(): BelongsTo
    {
        return $this->belongsTo(Grado::class, 'grado_origen_id');
    }

    /** @return HasMany<EvaluacionPendiente, $this> */
    public function evaluaciones(): HasMany
    {
        return $this->hasMany(EvaluacionPendiente::class, 'materia_pendiente_id')->orderBy('momento');
    }
}
