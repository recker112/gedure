<?php

namespace App\Models\Academico;

use App\Enums\Academico\EstadoInscripcion;
use App\Models\Documentos\Boleta;
use App\Models\Notas\CalificacionFinalPrimaria;
use App\Models\Notas\NotaLapso;
use App\Models\Notas\RevisionFinal;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Database\Factories\Academico\InscripcionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * Inscripción de un estudiante en una sección de un periodo escolar
 * (`inscripciones`, docs/fases/fase-2-academico.md §2.9).
 */
#[Table('inscripciones')]
#[Fillable([
    'periodo_escolar_id',
    'seccion_id',
    'estudiante_id',
    'numero_lista',
    'estado',
    'fecha_inscripcion',
    'inscrito_por',
    'retirado_at',
    'observaciones',
])]
class Inscripcion extends Model
{
    /** @use HasFactory<InscripcionFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'numero_lista' => 'integer',
            'estado' => EstadoInscripcion::class,
            'fecha_inscripcion' => 'date',
            'retirado_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<PeriodoEscolar, $this> */
    public function periodoEscolar(): BelongsTo
    {
        return $this->belongsTo(PeriodoEscolar::class, 'periodo_escolar_id');
    }

    /** @return BelongsTo<Seccion, $this> */
    public function seccion(): BelongsTo
    {
        return $this->belongsTo(Seccion::class, 'seccion_id');
    }

    /** @return BelongsTo<Estudiante, $this> */
    public function estudiante(): BelongsTo
    {
        return $this->belongsTo(Estudiante::class, 'estudiante_id');
    }

    /** @return BelongsTo<User, $this> */
    public function inscritoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'inscrito_por')->withTrashed();
    }

    /** @return HasMany<MateriaPendiente, $this> */
    public function materiasPendientes(): HasMany
    {
        return $this->hasMany(MateriaPendiente::class, 'inscripcion_id');
    }

    /** @return HasMany<NotaLapso, $this> */
    public function notasLapso(): HasMany
    {
        return $this->hasMany(NotaLapso::class, 'inscripcion_id');
    }

    /** @return HasMany<RevisionFinal, $this> */
    public function revisionesFinales(): HasMany
    {
        return $this->hasMany(RevisionFinal::class, 'inscripcion_id');
    }

    /** @return HasOne<CalificacionFinalPrimaria, $this> */
    public function calificacionFinalPrimaria(): HasOne
    {
        return $this->hasOne(CalificacionFinalPrimaria::class, 'inscripcion_id');
    }

    /** @return HasOne<Boleta, $this> */
    public function boleta(): HasOne
    {
        return $this->hasOne(Boleta::class, 'inscripcion_id');
    }
}
