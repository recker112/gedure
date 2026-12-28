<?php

namespace App\Models\Academico;

use App\Enums\Academico\EstadoPeriodo;
use App\Models\User;
use Database\Factories\Academico\PeriodoEscolarFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Periodo escolar del plantel (`periodos_escolares`,
 * docs/fases/fase-2-academico.md §2.1).
 *
 * Nace en `borrador` con sus 3 lapsos en `pendiente`. Como mucho existe un
 * periodo `activo` a la vez (garantizado por `PeriodoService` con
 * `lockForUpdate`).
 */
#[Table('periodos_escolares')]
#[Fillable([
    'nombre',
    'fecha_inicio',
    'fecha_fin',
    'estado',
    'abierto_at',
    'cerrado_at',
    'cerrado_por',
])]
class PeriodoEscolar extends Model
{
    /** @use HasFactory<PeriodoEscolarFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'fecha_inicio' => 'date',
            'fecha_fin' => 'date',
            'estado' => EstadoPeriodo::class,
            'abierto_at' => 'datetime',
            'cerrado_at' => 'datetime',
        ];
    }

    /**
     * Los 3 lapsos del periodo, ordenados por `numero` (1, 2, 3).
     *
     * @return HasMany<Lapso, $this>
     */
    public function lapsos(): HasMany
    {
        return $this->hasMany(Lapso::class, 'periodo_escolar_id')->orderBy('numero');
    }

    /** @return HasMany<Seccion, $this> */
    public function secciones(): HasMany
    {
        return $this->hasMany(Seccion::class, 'periodo_escolar_id');
    }

    /** @return HasMany<Inscripcion, $this> */
    public function inscripciones(): HasMany
    {
        return $this->hasMany(Inscripcion::class, 'periodo_escolar_id');
    }

    /** @return BelongsTo<User, $this> */
    public function cerradoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cerrado_por')->withTrashed();
    }

    /** @param  Builder<PeriodoEscolar>  $query */
    #[Scope]
    protected function activo(Builder $query): void
    {
        $query->where('estado', EstadoPeriodo::Activo);
    }
}
