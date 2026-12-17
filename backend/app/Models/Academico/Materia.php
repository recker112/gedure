<?php

namespace App\Models\Academico;

use Database\Factories\Academico\MateriaFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Catálogo único de materias del plantel (`materias`,
 * docs/fases/fase-2-academico.md §2.5).
 */
#[Table('materias')]
#[Fillable([
    'codigo',
    'nombre',
    'nombre_corto',
    'area',
    'es_pasantia',
    'activa',
])]
class Materia extends Model
{
    /** @use HasFactory<MateriaFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'es_pasantia' => 'boolean',
            'activa' => 'boolean',
        ];
    }

    /** @return HasMany<PensumMateria, $this> */
    public function pensumMaterias(): HasMany
    {
        return $this->hasMany(PensumMateria::class, 'materia_id');
    }

    /** @return HasMany<Asignacion, $this> */
    public function asignaciones(): HasMany
    {
        return $this->hasMany(Asignacion::class, 'materia_id');
    }

    /** @return HasMany<MateriaPendiente, $this> */
    public function materiasPendientes(): HasMany
    {
        return $this->hasMany(MateriaPendiente::class, 'materia_id');
    }

    /**
     * Búsqueda por código, nombre, nombre corto o área.
     *
     * @param  Builder<Materia>  $query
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
            ->where('codigo', 'like', $like)
            ->orWhere('nombre', 'like', $like)
            ->orWhere('nombre_corto', 'like', $like)
            ->orWhere('area', 'like', $like));
    }
}
