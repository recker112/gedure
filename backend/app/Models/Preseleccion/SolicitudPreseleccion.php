<?php

namespace App\Models\Preseleccion;

use App\Enums\Preseleccion\EstadoSolicitud;
use App\Enums\Usuarios\CondicionVivienda;
use App\Enums\Usuarios\Lateralidad;
use App\Enums\Usuarios\Nacionalidad;
use App\Enums\Usuarios\Parentesco;
use App\Enums\Usuarios\Sector;
use App\Enums\Usuarios\Sexo;
use App\Enums\Usuarios\TipoVivienda;
use App\Enums\Usuarios\Zona;
use App\Models\Academico\Grado;
use App\Models\Academico\Inscripcion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Database\Factories\Preseleccion\SolicitudPreseleccionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Solicitud de preselección de nuevo ingreso (`solicitudes_preseleccion`,
 * docs/fases/fase-8-preseleccion.md §3.3).
 */
#[Table('solicitudes_preseleccion')]
#[Fillable([
    'codigo',
    'convocatoria_id',
    'grado_id',
    'aspirante_nacionalidad',
    'aspirante_cedula',
    'aspirante_nombres',
    'aspirante_apellidos',
    'aspirante_fecha_nacimiento',
    'aspirante_sexo',
    'aspirante_estado_nacimiento',
    'aspirante_lugar_nacimiento',
    'aspirante_lateralidad',
    'aspirante_direccion',
    'aspirante_sector',
    'aspirante_tipo_vivienda',
    'aspirante_zona',
    'aspirante_condicion_vivienda',
    'plantel_procedencia',
    'ultimo_grado_cursado',
    'observaciones_postulante',
    'representante_cedula',
    'representante_nombre',
    'representante_email',
    'representante_telefono',
    'representante_sexo',
    'representante_direccion',
    'parentesco',
    'estado',
    'cita_at',
    'cita_lugar',
    'cita_notas',
    'mensaje_representante',
    'observaciones_internas',
    'revisado_por',
    'resuelta_at',
    'representante_user_id',
    'estudiante_id',
    'inscripcion_id',
])]
class SolicitudPreseleccion extends Model
{
    /** @use HasFactory<SolicitudPreseleccionFactory> */
    use HasFactory, SoftDeletes;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'aspirante_nacionalidad' => Nacionalidad::class,
            'aspirante_fecha_nacimiento' => 'date',
            'aspirante_sexo' => Sexo::class,
            'aspirante_lateralidad' => Lateralidad::class,
            'aspirante_sector' => Sector::class,
            'aspirante_tipo_vivienda' => TipoVivienda::class,
            'aspirante_zona' => Zona::class,
            'aspirante_condicion_vivienda' => CondicionVivienda::class,
            'representante_sexo' => Sexo::class,
            'parentesco' => Parentesco::class,
            'estado' => EstadoSolicitud::class,
            'cita_at' => 'datetime',
            'resuelta_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Convocatoria, $this> */
    public function convocatoria(): BelongsTo
    {
        return $this->belongsTo(Convocatoria::class, 'convocatoria_id');
    }

    /** @return BelongsTo<Grado, $this> */
    public function grado(): BelongsTo
    {
        return $this->belongsTo(Grado::class, 'grado_id');
    }

    /** @return BelongsTo<User, $this> */
    public function revisadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'revisado_por')->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function representanteUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'representante_user_id')->withTrashed();
    }

    /** @return BelongsTo<Estudiante, $this> */
    public function estudiante(): BelongsTo
    {
        return $this->belongsTo(Estudiante::class, 'estudiante_id');
    }

    /** @return BelongsTo<Inscripcion, $this> */
    public function inscripcion(): BelongsTo
    {
        return $this->belongsTo(Inscripcion::class, 'inscripcion_id');
    }

    public function nombreCompletoAspirante(): string
    {
        return trim($this->aspirante_nombres.' '.$this->aspirante_apellidos);
    }
}
