<?php

namespace App\Models\Documentos;

use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

/**
 * Configuración institucional del plantel (`configuracion_plantel`,
 * docs/fases/fase-4-documentos.md §3.1).
 *
 * Registro único (`id = 1`) usado en encabezados y firmas de boletas PDF y
 * documentos oficiales `.docx`.
 */
#[Table('configuracion_plantel')]
#[Fillable([
    'nombre',
    'nombre_corto',
    'codigo_dea',
    'rif',
    'dependencia',
    'entidad_federal',
    'municipio',
    'parroquia',
    'ciudad',
    'zona_educativa',
    'direccion',
    'telefono',
    'correo',
    'director_nombre',
    'director_cedula',
    'coordinador_evaluacion_nombre',
    'coordinador_evaluacion_cedula',
    'escudo_archivo',
    'actualizada_por',
])]
class ConfiguracionPlantel extends Model
{
    public const SINGLETON_ID = 1;

    /**
     * Devuelve el registro único del plantel, creándolo de forma idempotente
     * con los valores por defecto configurados si todavía no existe.
     */
    public static function actual(): self
    {
        $defecto = (array) config('documentos.plantel_defecto', []);

        return static::query()->firstOrCreate(
            ['id' => self::SINGLETON_ID],
            [
                'nombre' => (string) ($defecto['nombre'] ?? 'Complejo Educativo Privado APEP «La Candelaria»'),
                'nombre_corto' => (string) ($defecto['nombre_corto'] ?? 'C.E.P. APEP La Candelaria'),
                'dependencia' => (string) ($defecto['dependencia'] ?? 'Privada'),
            ],
        );
    }

    /** Indica si usa un escudo personalizado subido desde el panel. */
    public function tieneEscudoPersonalizado(): bool
    {
        return is_string($this->escudo_archivo)
            && $this->escudo_archivo !== ''
            && Storage::disk('local')->exists($this->escudo_archivo);
    }

    /** Ruta absoluta al archivo de escudo vigente (personalizado o base). */
    public function rutaEscudoAbsoluta(): ?string
    {
        if ($this->tieneEscudoPersonalizado()) {
            return Storage::disk('local')->path($this->escudo_archivo);
        }

        $defecto = (string) config('documentos.escudo_defecto', resource_path('assets/escudo.png'));

        return is_file($defecto) ? $defecto : null;
    }

    /** Elimina el escudo personalizado del disco privado si existe. */
    public function borrarEscudoPersonalizado(): void
    {
        if (is_string($this->escudo_archivo) && $this->escudo_archivo !== '') {
            Storage::disk('local')->delete($this->escudo_archivo);
        }
    }

    /** @return BelongsTo<User, $this> */
    public function actualizadaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actualizada_por')->withTrashed();
    }
}
