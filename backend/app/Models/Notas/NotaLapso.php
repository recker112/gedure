<?php

namespace App\Models\Notas;

use App\Enums\Notas\NotaLiteral;
use App\Enums\Notas\OrigenNota;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\User;
use Database\Factories\Notas\NotaLapsoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Nota definitiva de un estudiante en una materia durante un lapso
 * (`notas_lapso`, docs/fases/fase-3-notas.md §2.1).
 */
#[Table('notas_lapso')]
#[Fillable([
    'inscripcion_id',
    'materia_id',
    'lapso_id',
    'nota_numerica',
    'nota_literal',
    'descripcion',
    'origen',
    'cargada_por',
])]
class NotaLapso extends Model
{
    /** @use HasFactory<NotaLapsoFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'nota_numerica' => 'integer',
            'nota_literal' => NotaLiteral::class,
            'origen' => OrigenNota::class,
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
    public function cargadaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cargada_por')->withTrashed();
    }

    /**
     * Snapshot compacto para `notas_historial`.
     *
     * @return array{nota_numerica: int|null, nota_literal: string|null, descripcion: string|null}
     */
    public function snapshot(): array
    {
        return [
            'nota_numerica' => $this->nota_numerica,
            'nota_literal' => $this->nota_literal?->value,
            'descripcion' => $this->descripcion,
        ];
    }
}
