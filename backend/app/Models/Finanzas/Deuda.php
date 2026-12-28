<?php

namespace App\Models\Finanzas;

use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\Moneda;
use App\Enums\Finanzas\TipoConcepto;
use App\Models\Academico\PeriodoEscolar;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Obligación económica asignada a un representante (`deudas`,
 * docs/fases/fase-5-finanzas.md §3.5).
 */
#[Table('deudas')]
#[Fillable([
    'lote_id',
    'concepto_id',
    'periodo_escolar_id',
    'estudiante_id',
    'representante_id',
    'tipo',
    'descripcion',
    'mes_correspondiente',
    'moneda',
    'monto_original_centavos',
    'descuento_centavos',
    'monto_centavos',
    'pagado_centavos',
    'estado',
    'fecha_emision',
    'fecha_vencimiento',
    'pagada_at',
    'motivo_ajuste',
    'creada_por',
    'anulada_por',
    'anulada_at',
])]
class Deuda extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'tipo' => TipoConcepto::class,
            'moneda' => Moneda::class,
            'monto_original_centavos' => 'integer',
            'descuento_centavos' => 'integer',
            'monto_centavos' => 'integer',
            'pagado_centavos' => 'integer',
            'estado' => EstadoDeuda::class,
            'fecha_emision' => 'date',
            'fecha_vencimiento' => 'date',
            'pagada_at' => 'datetime',
            'anulada_at' => 'datetime',
        ];
    }

    public function saldoPendienteCentavos(): int
    {
        if (! $this->estado->admiteAbono()) {
            return 0;
        }

        return max(0, $this->monto_centavos - $this->pagado_centavos);
    }

    /** Estado derivado: vencida si sigue abierta y superó `fecha_vencimiento + diasGracia`. */
    public function estaVencida(int $diasGracia, ?CarbonInterface $hoy = null): bool
    {
        if (! $this->estado->admiteAbono()) {
            return false;
        }

        $tz = (string) config('app.school_timezone', 'America/Caracas');
        $fechaHoy = $hoy !== null
            ? CarbonImmutable::instance($hoy)->setTimezone($tz)->startOfDay()
            : CarbonImmutable::now($tz)->startOfDay();

        $limite = CarbonImmutable::parse($this->fecha_vencimiento->toDateString(), $tz)
            ->addDays(max(0, $diasGracia))
            ->startOfDay();

        return $fechaHoy->gt($limite);
    }

    /** @return BelongsTo<DeudaLote, $this> */
    public function lote(): BelongsTo
    {
        return $this->belongsTo(DeudaLote::class, 'lote_id');
    }

    /** @return BelongsTo<ConceptoCobro, $this> */
    public function concepto(): BelongsTo
    {
        return $this->belongsTo(ConceptoCobro::class, 'concepto_id');
    }

    /** @return BelongsTo<PeriodoEscolar, $this> */
    public function periodoEscolar(): BelongsTo
    {
        return $this->belongsTo(PeriodoEscolar::class, 'periodo_escolar_id');
    }

    /** @return BelongsTo<Estudiante, $this> */
    public function estudiante(): BelongsTo
    {
        return $this->belongsTo(Estudiante::class, 'estudiante_id');
    }

    /** @return BelongsTo<User, $this> */
    public function representante(): BelongsTo
    {
        return $this->belongsTo(User::class, 'representante_id')->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function creadaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creada_por')->withTrashed();
    }

    /** @return BelongsTo<User, $this> */
    public function anuladaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'anulada_por')->withTrashed();
    }

    /** @return HasMany<DeudaAbono, $this> */
    public function abonos(): HasMany
    {
        return $this->hasMany(DeudaAbono::class, 'deuda_id')->orderByDesc('id');
    }
}
