<?php

namespace App\Services\Finanzas;

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Finanzas\EstadoLoteFinanza;
use App\Enums\Finanzas\OrigenLoteFinanza;
use App\Enums\Finanzas\TipoConcepto;
use App\Jobs\Finanzas\GenerarLoteDeudas;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Finanzas\ConceptoCobro;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\DeudaLote;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;

/**
 * Evalúa y encola lotes automáticos de mensualidad para el mes actual.
 */
class MensualidadAutomaticaService
{
    private const MESES_ES = [
        1 => 'Enero', 2 => 'Febrero', 3 => 'Marzo', 4 => 'Abril',
        5 => 'Mayo', 6 => 'Junio', 7 => 'Julio', 8 => 'Agosto',
        9 => 'Septiembre', 10 => 'Octubre', 11 => 'Noviembre', 12 => 'Diciembre',
    ];

    /**
     * @return array{encolados: list<DeudaLote>, motivo: ?string}
     */
    public function encolar(?CarbonInterface $hoy = null): array
    {
        $config = ConfiguracionFinanzas::actual();
        if (! $config->generacion_mensual_activa) {
            return ['encolados' => [], 'motivo' => __('finanzas.lote_generacion_inactiva')];
        }

        $tz = (string) config('app.school_timezone', 'America/Caracas');
        $fecha = $hoy !== null ? CarbonImmutable::instance($hoy)->setTimezone($tz)->startOfDay() : CarbonImmutable::now($tz)->startOfDay();
        $meses = $config->meses_generacion;

        if ($fecha->day < $config->dia_generacion_mensual || (is_array($meses) && $meses !== [] && ! in_array($fecha->month, $meses, true))) {
            return ['encolados' => [], 'motivo' => __('finanzas.lote_fuera_de_calendario')];
        }

        $periodo = PeriodoEscolar::query()->where('estado', EstadoPeriodo::Activo)->first();
        if ($periodo === null) {
            return ['encolados' => [], 'motivo' => __('finanzas.lote_sin_periodo_activo')];
        }

        $mesStr = $fecha->format('Y-m');
        $fechaEmision = $fecha->toDateString();
        $diaVenc = min($config->dia_vencimiento_mensualidad, $fecha->daysInMonth);
        $fechaVenc = $fecha->day($diaVenc)->toDateString();
        $nombreMes = self::MESES_ES[$fecha->month] ?? $mesStr;

        $conceptos = ConceptoCobro::query()->activos()->where('tipo', TipoConcepto::Mensualidad->value)->get();
        $encolados = [];

        foreach ($conceptos as $concepto) {
            $yaExiste = DeudaLote::query()
                ->where('periodo_escolar_id', $periodo->id)
                ->where('concepto_id', $concepto->id)
                ->where('origen', OrigenLoteFinanza::Automatico->value)
                ->where('mes_correspondiente', $mesStr)
                ->where('estado', '!=', EstadoLoteFinanza::Fallido->value)
                ->exists();

            if ($yaExiste) {
                continue;
            }

            $alcance = $concepto->plan_estudio_id !== null
                ? ['tipo' => 'plan', 'id' => $concepto->plan_estudio_id, 'nivel' => null]
                : ['tipo' => 'periodo', 'id' => null, 'nivel' => $concepto->nivel?->value];

            $lote = DeudaLote::query()->create([
                'periodo_escolar_id' => $periodo->id,
                'concepto_id' => $concepto->id,
                'origen' => OrigenLoteFinanza::Automatico,
                'tipo' => TipoConcepto::Mensualidad,
                'descripcion' => "{$concepto->nombre} · {$nombreMes} {$fecha->year}",
                'mes_correspondiente' => $mesStr,
                'moneda' => $concepto->moneda->value,
                'monto_centavos' => $concepto->monto_centavos,
                'fecha_emision' => $fechaEmision,
                'fecha_vencimiento' => $fechaVenc,
                'alcance' => [
                    ...$alcance,
                    'omitir_becados' => ! $concepto->aplica_becados,
                    'auto_cobrar_monedero' => $config->auto_cobrar_mensualidad,
                ],
                'estado' => EstadoLoteFinanza::Pendiente,
                'solicitado_por' => null,
            ]);

            GenerarLoteDeudas::dispatch($lote->id);
            $encolados[] = $lote;
        }

        return ['encolados' => $encolados, 'motivo' => null];
    }
}
