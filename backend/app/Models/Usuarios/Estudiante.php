<?php

namespace App\Models\Usuarios;

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Usuarios\CondicionVivienda;
use App\Enums\Usuarios\EstadoEstudiante;
use App\Enums\Usuarios\Lateralidad;
use App\Enums\Usuarios\Nacionalidad;
use App\Enums\Usuarios\Sector;
use App\Enums\Usuarios\Sexo;
use App\Enums\Usuarios\TipoVivienda;
use App\Enums\Usuarios\Zona;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\MateriaPendiente;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\ExencionMorosidad;
use App\Models\User;
use Database\Factories\Usuarios\EstudianteFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * Estudiante registrado en el plantel (docs/fases/fase-1-usuarios.md §2.3).
 *
 * No tiene cuenta propia ni inicia sesión; se vincula N:M con sus
 * representantes (`representantes()`) a través del pivote `Representacion`.
 */
#[Table('estudiantes')]
#[Fillable([
    'cedula',
    'nacionalidad',
    'nombres',
    'apellidos',
    'fecha_nacimiento',
    'sexo',
    'estado_nacimiento',
    'lugar_nacimiento',
    'lateralidad',
    'direccion',
    'sector',
    'tipo_vivienda',
    'zona',
    'condicion_vivienda',
    'becado',
    'alojado',
    'estado',
    'observaciones',
])]
class Estudiante extends Model
{
    /** @use HasFactory<EstudianteFactory> */
    use HasFactory;

    /** Máximo de dígitos admitidos en `cedula` (incluye cédula escolar). */
    public const CEDULA_MAX_DIGITOS = 12;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'nacionalidad' => Nacionalidad::class,
            'fecha_nacimiento' => 'date',
            'sexo' => Sexo::class,
            'lateralidad' => Lateralidad::class,
            'sector' => Sector::class,
            'tipo_vivienda' => TipoVivienda::class,
            'zona' => Zona::class,
            'condicion_vivienda' => CondicionVivienda::class,
            'becado' => 'boolean',
            'alojado' => 'boolean',
            'estado' => EstadoEstudiante::class,
        ];
    }

    /** Nombre legible del estudiante para bitácora y exportación. */
    public function nombreCompleto(): string
    {
        return trim($this->nombres.' '.$this->apellidos);
    }

    /**
     * Representantes vinculados (incluye los dados de baja, que conservan el
     * vínculo histórico aunque pierdan acceso).
     *
     * @return BelongsToMany<User, $this, Representacion>
     */
    public function representantes(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'estudiante_representante', 'estudiante_id', 'user_id')
            ->using(Representacion::class)
            ->withPivot('id', 'parentesco', 'principal')
            ->withTimestamps()
            ->withTrashed()
            ->orderByDesc('estudiante_representante.principal')
            ->orderBy('users.name');
    }

    /** Representante marcado como principal, o `null` si no hay ninguno. */
    public function representantePrincipal(): ?User
    {
        if ($this->relationLoaded('representantes')) {
            return $this->representantes->first(fn (User $u) => (bool) $u->pivot?->principal);
        }

        return $this->representantes()->wherePivot('principal', true)->first();
    }

    /** @return HasMany<Inscripcion, $this> */
    public function inscripciones(): HasMany
    {
        return $this->hasMany(Inscripcion::class, 'estudiante_id');
    }

    /**
     * Inscripción del periodo escolar actualmente `activo`, o `null` si no está
     * inscrito en él (o no hay periodo activo).
     *
     * @return HasOne<Inscripcion, $this>
     */
    public function inscripcionActual(): HasOne
    {
        return $this->hasOne(Inscripcion::class, 'estudiante_id')
            ->whereHas('periodoEscolar', fn (Builder $q) => $q->where('estado', EstadoPeriodo::Activo));
    }

    /** @return HasMany<MateriaPendiente, $this> */
    public function materiasPendientes(): HasMany
    {
        return $this->hasMany(MateriaPendiente::class, 'estudiante_id');
    }

    /** @return HasMany<Deuda, $this> */
    public function deudas(): HasMany
    {
        return $this->hasMany(Deuda::class, 'estudiante_id');
    }

    /** @return HasMany<ExencionMorosidad, $this> */
    public function exencionesMorosidad(): HasMany
    {
        return $this->hasMany(ExencionMorosidad::class, 'estudiante_id');
    }

    /**
     * Búsqueda por nombres, apellidos o cédula (escapa `%` y `_`).
     *
     * @param  Builder<Estudiante>  $query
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
            ->where('nombres', 'like', $like)
            ->orWhere('apellidos', 'like', $like)
            ->orWhere('cedula', 'like', $like));
    }
}
