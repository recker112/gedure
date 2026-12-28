<?php

namespace App\Models\Preseleccion;

use App\Enums\Preseleccion\EstadoConvocatoria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\User;
use Database\Factories\Preseleccion\ConvocatoriaFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Convocatoria de preselección de nuevos ingresos (`convocatorias_preseleccion`,
 * docs/fases/fase-8-preseleccion.md §3.1).
 */
#[Table('convocatorias_preseleccion')]
#[Fillable([
    'periodo_escolar_id',
    'titulo',
    'descripcion',
    'instrucciones',
    'estado',
    'fecha_inicio',
    'fecha_fin',
    'creado_por',
    'actualizado_por',
])]
class Convocatoria extends Model
{
    /** @use HasFactory<ConvocatoriaFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'estado' => EstadoConvocatoria::class,
            'fecha_inicio' => 'date',
            'fecha_fin' => 'date',
        ];
    }

    /** @return BelongsTo<PeriodoEscolar, $this> */
    public function periodoEscolar(): BelongsTo
    {
        return $this->belongsTo(PeriodoEscolar::class, 'periodo_escolar_id');
    }

    /** @return HasMany<ConvocatoriaCupo, $this> */
    public function cupos(): HasMany
    {
        return $this->hasMany(ConvocatoriaCupo::class, 'convocatoria_id');
    }

    /** @return HasMany<SolicitudPreseleccion, $this> */
    public function solicitudes(): HasMany
    {
        return $this->hasMany(SolicitudPreseleccion::class, 'convocatoria_id');
    }

    /** @return BelongsTo<User, $this> */
    public function creadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creado_por')->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function actualizadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actualizado_por')->withTrashed();
    }

    /**
     * Indica si la convocatoria está abierta y hoy (en `school_timezone`) cae
     * dentro del rango `[fecha_inicio, fecha_fin]` cuando esas fechas existen.
     */
    public function aceptaSolicitudesHoy(): bool
    {
        if ($this->estado !== EstadoConvocatoria::Abierta) {
            return false;
        }

        $hoy = now(config('app.school_timezone'))->toDateString();

        if ($this->fecha_inicio !== null && $hoy < $this->fecha_inicio->toDateString()) {
            return false;
        }

        if ($this->fecha_fin !== null && $hoy > $this->fecha_fin->toDateString()) {
            return false;
        }

        return true;
    }
}
