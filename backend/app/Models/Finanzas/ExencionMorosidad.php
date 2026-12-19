<?php

namespace App\Models\Finanzas;

use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Exención / convenio de pago temporal para desbloquear boleta y notas de un
 * estudiante (`exenciones_morosidad`, docs/fases/fase-5-finanzas.md §3.9).
 */
#[Table('exenciones_morosidad')]
#[Fillable([
    'estudiante_id',
    'hasta_fecha',
    'motivo',
    'otorgada_por',
    'revocada_por',
    'revocada_at',
])]
class ExencionMorosidad extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'hasta_fecha' => 'date',
            'revocada_at' => 'datetime',
        ];
    }

    public function estaActiva(?CarbonInterface $hoy = null): bool
    {
        if ($this->revocada_at !== null) {
            return false;
        }

        if ($this->hasta_fecha === null) {
            return true;
        }

        $tz = (string) config('app.school_timezone', 'America/Caracas');
        $fechaHoy = $hoy !== null
            ? CarbonImmutable::instance($hoy)->setTimezone($tz)->toDateString()
            : CarbonImmutable::now($tz)->toDateString();

        return $this->hasta_fecha->toDateString() >= $fechaHoy;
    }

    /** @param Builder<ExencionMorosidad> $query */
    #[Scope]
    protected function activas(Builder $query, ?CarbonInterface $hoy = null): void
    {
        $tz = (string) config('app.school_timezone', 'America/Caracas');
        $fechaHoy = $hoy !== null
            ? CarbonImmutable::instance($hoy)->setTimezone($tz)->toDateString()
            : CarbonImmutable::now($tz)->toDateString();

        $query->whereNull('revocada_at')
            ->where(fn (Builder $w) => $w->whereNull('hasta_fecha')->orWhereDate('hasta_fecha', '>=', $fechaHoy));
    }

    /** @return BelongsTo<Estudiante, $this> */
    public function estudiante(): BelongsTo
    {
        return $this->belongsTo(Estudiante::class, 'estudiante_id');
    }

    /** @return BelongsTo<User, $this> */
    public function otorgadaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'otorgada_por')->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function revocadaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'revocada_por')->withTrashed();
    }
}
