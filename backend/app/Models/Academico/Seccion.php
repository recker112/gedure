<?php

namespace App\Models\Academico;

use App\Models\User;
use App\Policies\Academico\SeccionPolicy;
use Database\Factories\Academico\SeccionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Sección de un grado dentro de un periodo escolar (`secciones`,
 * docs/fases/fase-2-academico.md §2.7).
 */
#[Table('secciones')]
#[Fillable([
    'periodo_escolar_id',
    'grado_id',
    'letra',
    'codigo',
    'capacidad',
    'docente_guia_id',
    'activa',
])]
#[UsePolicy(SeccionPolicy::class)]
class Seccion extends Model
{
    /** @use HasFactory<SeccionFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'capacidad' => 'integer',
            'activa' => 'boolean',
        ];
    }

    /** @return BelongsTo<PeriodoEscolar, $this> */
    public function periodoEscolar(): BelongsTo
    {
        return $this->belongsTo(PeriodoEscolar::class, 'periodo_escolar_id');
    }

    /** @return BelongsTo<Grado, $this> */
    public function grado(): BelongsTo
    {
        return $this->belongsTo(Grado::class, 'grado_id');
    }

    /** @return BelongsTo<User, $this> */
    public function docenteGuia(): BelongsTo
    {
        return $this->belongsTo(User::class, 'docente_guia_id')->withTrashed();
    }

    /** @return HasMany<Asignacion, $this> */
    public function asignaciones(): HasMany
    {
        return $this->hasMany(Asignacion::class, 'seccion_id');
    }

    /** @return HasMany<Inscripcion, $this> */
    public function inscripciones(): HasMany
    {
        return $this->hasMany(Inscripcion::class, 'seccion_id');
    }

    /**
     * Acota las secciones visibles según `SeccionPolicy::veTodas`: un profesor
     * sin permisos administrativos solo ve sus secciones asignadas o guiadas.
     *
     * @param  Builder<Seccion>  $query
     */
    #[Scope]
    protected function visiblesPara(Builder $query, User $user): void
    {
        if (SeccionPolicy::veTodas($user)) {
            return;
        }

        $query->where(fn (Builder $w) => $w
            ->where('secciones.docente_guia_id', $user->id)
            ->orWhereHas('asignaciones', fn (Builder $a) => $a->where('profesor_id', $user->id)));
    }

    /**
     * Búsqueda por letra, código, grado, plan o docente guía.
     *
     * @param  Builder<Seccion>  $query
     */
    #[Scope]
    protected function buscar(Builder $query, string $q): void
    {
        $texto = trim($q);
        if ($texto === '') {
            return;
        }

        $like = '%'.addcslashes($texto, '\\%_').'%';

        $query->where(fn (Builder $w) => $w
            ->where('secciones.letra', 'like', $like)
            ->orWhere('secciones.codigo', 'like', $like)
            ->orWhereHas('grado', fn (Builder $g) => $g
                ->where('nombre', 'like', $like)
                ->orWhere('nombre_corto', 'like', $like)
                ->orWhereHas('planEstudio', fn (Builder $p) => $p->where('nombre', 'like', $like)))
            ->orWhereHas('docenteGuia', fn (Builder $u) => $u->where('name', 'like', $like)));
    }
}
