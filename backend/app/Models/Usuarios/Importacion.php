<?php

namespace App\Models\Usuarios;

use App\Enums\Usuarios\EstadoImportacion;
use App\Enums\Usuarios\TipoImportacion;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Prunable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

/**
 * Importación masiva de representantes/estudiantes o personal
 * (docs/fases/fase-1-usuarios.md §2.6 y §4.7).
 *
 * El archivo se guarda en el disco privado `local` (`importaciones/{id}.{ext}`).
 * `model:prune` elimina tanto la fila (y sus `importacion_filas` por cascada)
 * como el archivo cuando supera `usuarios.importacion.conservar_dias` días.
 */
#[Table('importaciones')]
#[Fillable([
    'tipo',
    'estado',
    'archivo',
    'nombre_original',
    'user_id',
    'opciones',
    'resumen',
    'error',
    'validada_at',
    'aplicada_at',
])]
class Importacion extends Model
{
    use Prunable;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'tipo' => TipoImportacion::class,
            'estado' => EstadoImportacion::class,
            'opciones' => 'array',
            'resumen' => 'array',
            'validada_at' => 'datetime',
            'aplicada_at' => 'datetime',
        ];
    }

    /**
     * `model:prune` (routes/console.php): importaciones con más de
     * `usuarios.importacion.conservar_dias` días.
     */
    public function prunable(): Builder
    {
        $limite = now()->subDays((int) config('usuarios.importacion.conservar_dias', 30));

        return static::where('created_at', '<', $limite);
    }

    /** Borra el archivo privado antes de eliminar el registro. */
    protected function pruning(): void
    {
        $this->borrarArchivo();
    }

    /** Elimina el archivo almacenado en disco `local` si existe. */
    public function borrarArchivo(): void
    {
        if (is_string($this->archivo) && $this->archivo !== '') {
            Storage::disk('local')->delete($this->archivo);
        }
    }

    /**
     * Persona que subió el archivo (también si fue dada de baja).
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    /** @return HasMany<ImportacionFila, $this> */
    public function filas(): HasMany
    {
        return $this->hasMany(ImportacionFila::class);
    }
}
