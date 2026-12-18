<?php

namespace App\Models\Documentos;

use App\Enums\Documentos\EstadoBoleta;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

/**
 * Boleta escolar PDF acumulativa por estudiante y periodo (`boletas`,
 * docs/fases/fase-4-documentos.md §3.2).
 *
 * Existe una sola boleta por inscripción (`inscripcion_id` único), que se
 * regenera y actualiza conforme avanzan los lapsos (`lapso_hasta`: 1 → 2 → 3).
 */
#[Table('boletas')]
#[Fillable([
    'inscripcion_id',
    'seccion_id',
    'periodo_escolar_id',
    'lapso_hasta',
    'estado',
    'archivo',
    'hash_datos',
    'observacion',
    'generada_por',
    'generada_at',
    'publicada_por',
    'publicada_at',
])]
class Boleta extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'lapso_hasta' => 'integer',
            'estado' => EstadoBoleta::class,
            'generada_at' => 'datetime',
            'publicada_at' => 'datetime',
        ];
    }

    public function estaPublicada(): bool
    {
        return $this->estado === EstadoBoleta::Publicada;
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

    /** @return BelongsTo<Inscripcion, $this> */
    public function inscripcion(): BelongsTo
    {
        return $this->belongsTo(Inscripcion::class, 'inscripcion_id');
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
    public function generadaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'generada_por')->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function publicadaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'publicada_por')->withTrashed();
    }
}
