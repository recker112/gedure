<?php

namespace App\Models\Documentos;

use App\Enums\Documentos\EstadoLoteDocumento;
use App\Enums\Documentos\TipoDocumentoOficial;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Prunable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

/**
 * Documento oficial `.docx` emitido y almacenado en el disco privado `local`
 * (`documentos_emitidos`, docs/fases/fase-4-documentos.md §3.5).
 *
 * `model:prune` limpia los registros y sus archivos `.docx` cuando superan
 * `documentos.retencion_dias` días.
 */
#[Table('documentos_emitidos')]
#[Fillable([
    'tipo',
    'plantilla_id',
    'periodo_escolar_id',
    'seccion_id',
    'estudiante_id',
    'estado',
    'archivo',
    'nombre_descarga',
    'parametros',
    'error',
    'emitido_por',
    'emitido_at',
])]
class DocumentoEmitido extends Model
{
    use Prunable;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'tipo' => TipoDocumentoOficial::class,
            'estado' => EstadoLoteDocumento::class,
            'parametros' => 'array',
            'emitido_at' => 'datetime',
        ];
    }

    /**
     * `model:prune` (routes/console.php): documentos emitidos con más de
     * `documentos.retencion_dias` días.
     *
     * @return Builder<self>
     */
    public function prunable(): Builder
    {
        $limite = now()->subDays((int) config('documentos.retencion_dias', 90));

        return static::where('created_at', '<', $limite);
    }

    protected function pruning(): void
    {
        $this->borrarArchivo();
    }

    public function existeArchivo(): bool
    {
        return is_string($this->archivo)
            && $this->archivo !== ''
            && Storage::disk('local')->exists($this->archivo);
    }

    public function borrarArchivo(): void
    {
        if (is_string($this->archivo) && $this->archivo !== '') {
            Storage::disk('local')->delete($this->archivo);
        }
    }

    /** @return BelongsTo<PlantillaDocumento, $this> */
    public function plantilla(): BelongsTo
    {
        return $this->belongsTo(PlantillaDocumento::class, 'plantilla_id');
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
    public function emitidoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'emitido_por')->withTrashed();
    }
}
