<?php

namespace App\Models\Academico;

use App\Models\User;
use Database\Factories\Academico\AsignacionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Asignación profesor–materia–sección (`asignaciones`,
 * docs/fases/fase-2-academico.md §2.8).
 */
#[Table('asignaciones')]
#[Fillable([
    'seccion_id',
    'materia_id',
    'profesor_id',
])]
class Asignacion extends Model
{
    /** @use HasFactory<AsignacionFactory> */
    use HasFactory;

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

    /** @return BelongsTo<User, $this> */
    public function profesor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'profesor_id')->withTrashed();
    }
}
