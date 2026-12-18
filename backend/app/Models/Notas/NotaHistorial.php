<?php

namespace App\Models\Notas;

use App\Enums\Notas\AccionHistorialNota;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Registro inmutable (append-only) de cambios sobre notas oficiales
 * (`notas_historial`, docs/fases/fase-3-notas.md §2.7).
 */
#[Table('notas_historial')]
#[Fillable([
    'entidad_tipo',
    'entidad_id',
    'inscripcion_id',
    'materia_id',
    'lapso_id',
    'accion',
    'valor_anterior',
    'valor_nuevo',
    'motivo',
    'actor_id',
    'created_at',
])]
class NotaHistorial extends Model
{
    public const UPDATED_AT = null;

    public const TIPO_NOTA_LAPSO = 'nota_lapso';

    public const TIPO_REVISION_FINAL = 'revision_final';

    public const TIPO_EVALUACION_PENDIENTE = 'evaluacion_pendiente';

    public const TIPO_FINAL_PRIMARIA = 'calificacion_final_primaria';

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'accion' => AccionHistorialNota::class,
            'valor_anterior' => 'array',
            'valor_nuevo' => 'array',
            'created_at' => 'datetime',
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

    /** @return BelongsTo<Lapso, $this> */
    public function lapso(): BelongsTo
    {
        return $this->belongsTo(Lapso::class, 'lapso_id');
    }

    /** @return BelongsTo<User, $this> */
    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id')->withTrashed();
    }
}
