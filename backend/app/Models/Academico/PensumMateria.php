<?php

namespace App\Models\Academico;

use Database\Factories\Academico\PensumMateriaFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Entrada del pensum de un grado (`pensum_materias`,
 * docs/fases/fase-2-academico.md §2.6).
 */
#[Table('pensum_materias')]
#[Fillable([
    'grado_id',
    'materia_id',
    'orden',
    'horas_semanales',
    'obligatoria',
])]
class PensumMateria extends Model
{
    /** @use HasFactory<PensumMateriaFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'orden' => 'integer',
            'horas_semanales' => 'integer',
            'obligatoria' => 'boolean',
        ];
    }

    /** @return BelongsTo<Grado, $this> */
    public function grado(): BelongsTo
    {
        return $this->belongsTo(Grado::class, 'grado_id');
    }

    /** @return BelongsTo<Materia, $this> */
    public function materia(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'materia_id');
    }
}
