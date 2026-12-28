<?php

namespace App\Models\Documentos;

use App\Enums\Documentos\EstadoLoteDocumento;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Lote en cola de generación masiva de boletas PDF para una sección
 * (`boleta_lotes`, docs/fases/fase-4-documentos.md §3.3).
 */
#[Table('boleta_lotes')]
#[Fillable([
    'seccion_id',
    'periodo_escolar_id',
    'lapso_hasta',
    'estado',
    'publicar_al_terminar',
    'observacion',
    'total',
    'procesadas',
    'fallidas',
    'error',
    'solicitado_por',
    'completado_at',
])]
class BoletaLote extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'lapso_hasta' => 'integer',
            'estado' => EstadoLoteDocumento::class,
            'publicar_al_terminar' => 'boolean',
            'total' => 'integer',
            'procesadas' => 'integer',
            'fallidas' => 'integer',
            'completado_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Seccion, $this> */
    public function seccion(): BelongsTo
    {
        return $this->belongsTo(Seccion::class, 'seccion_id');
    }

    /** @return BelongsTo<PeriodoEscolar, $this> */
    public function periodoEscolar(): BelongsTo
    {
        return $this->belongsTo(PeriodoEscolar::class, 'periodo_escolar_id');
    }

    /** @return BelongsTo<User, $this> */
    public function solicitadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'solicitado_por')->withTrashed();
    }
}
