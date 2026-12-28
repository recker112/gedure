<?php

namespace App\Services\Finanzas;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Finanzas\EstadoDeuda;
use App\Enums\Finanzas\EstadoLoteFinanza;
use App\Enums\Finanzas\OrigenLoteFinanza;
use App\Enums\Finanzas\TipoConcepto;
use App\Events\Comunicacion\TrabajoActualizado;
use App\Jobs\Finanzas\GenerarLoteDeudas;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Finanzas\ConceptoCobro;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\DeudaLote;
use App\Models\User;
use App\Notifications\Finanzas\DeudaCreadaNotification;
use App\Notifications\Sistema\TrabajoFinalizadoNotification;
use App\Support\Dinero;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Generación masiva de deudas en cola y programación mensual automática
 * (docs/fases/fase-5-finanzas.md §3.4 y §4.2).
 */
class LoteDeudaService
{
    private const MAX_INCIDENCIAS = 200;

    private const MESES_ES = [
        1 => 'Enero', 2 => 'Febrero', 3 => 'Marzo', 4 => 'Abril',
        5 => 'Mayo', 6 => 'Junio', 7 => 'Julio', 8 => 'Agosto',
        9 => 'Septiembre', 10 => 'Octubre', 11 => 'Noviembre', 12 => 'Diciembre',
    ];

    public function __construct(private readonly DeudaService $deudas) {}

    /**
     * Previsualización sin escrituras antes de confirmar un lote manual.
     *
     * @param  array<string, mixed>  $datos
     * @return array<string, mixed>
     */
    public function previsualizar(array $datos): array
    {
        $alcance = (array) ($datos['alcance'] ?? []);
        $tipo = TipoConcepto::from((string) $datos['tipo']);
        $periodoId = (int) $datos['periodo_escolar_id'];
        $mes = $datos['mes_correspondiente'] ?? null;
        $omitirBecados = (bool) ($alcance['omitir_becados'] ?? true);
        $montoCentavos = Dinero::desdeDecimal((string) $datos['monto']);

        $inscripciones = $this->consultarInscripciones($periodoId, $alcance);
        $aCrear = 0;
        $yaFacturadas = 0;
        $becadosOmitidos = 0;
        $sinRepresentante = [];

        foreach ($inscripciones as $inscripcion) {
            $est = $inscripcion->estudiante;
            if ($omitirBecados && $est->becado) {
                $becadosOmitidos++;

                continue;
            }
            if ($this->yaFacturada($est->id, $periodoId, $tipo, $mes)) {
                $yaFacturadas++;

                continue;
            }
            if ($est->representantePrincipal() === null) {
                if (count($sinRepresentante) < self::MAX_INCIDENCIAS) {
                    $sinRepresentante[] = [
                        'estudiante_id' => $est->id,
                        'estudiante' => $est->nombreCompleto(),
                        'cedula' => $est->nacionalidad->value.'-'.$est->cedula,
                        'motivo' => __('finanzas.deuda_sin_representante'),
                    ];
                }

                continue;
            }
            $aCrear++;
        }

        $totalEstimado = $aCrear * $montoCentavos;

        return [
            'total_objetivo' => $inscripciones->count(),
            'a_crear' => $aCrear,
            'ya_facturadas' => $yaFacturadas,
            'becados_omitidos' => $becadosOmitidos,
            'sin_representante_principal_count' => count($sinRepresentante),
            'sin_representante_principal' => $sinRepresentante,
            'moneda' => (string) $datos['moneda'],
            'monto_unitario_centavos' => $montoCentavos,
            'monto_total_estimado_centavos' => $totalEstimado,
            'monto_total_estimado' => Dinero::aDecimal($totalEstimado),
        ];
    }

    /**
     * @param  array<string, mixed>  $filtros
     * @return LengthAwarePaginator<int, DeudaLote>
     */
    public function listar(array $filtros = [], int $perPage = 20): LengthAwarePaginator
    {
        return DeudaLote::query()
            ->with(['periodoEscolar:id,nombre', 'concepto:id,nombre', 'solicitadoPor:id,name,username'])
            ->withCount([
                'deudas as deudas_pagadas_count' => fn ($q) => $q->where('estado', EstadoDeuda::Pagada->value),
                'deudas as deudas_abiertas_count' => fn ($q) => $q->whereIn('estado', [EstadoDeuda::Pendiente->value, EstadoDeuda::Parcial->value]),
                'deudas as deudas_exoneradas_count' => fn ($q) => $q->where('estado', EstadoDeuda::Exonerada->value),
            ])
            ->when(! empty($filtros['periodo_escolar_id']), fn ($q) => $q->where('periodo_escolar_id', (int) $filtros['periodo_escolar_id']))
            ->when(! empty($filtros['estado']), fn ($q) => $q->where('estado', (string) $filtros['estado']))
            ->when(! empty($filtros['origen']), fn ($q) => $q->where('origen', (string) $filtros['origen']))
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    /** @param array<string, mixed> $datos */
    public function encolarManual(array $datos, int $actorId): DeudaLote
    {
        $alcance = (array) ($datos['alcance'] ?? []);
        $lote = DeudaLote::query()->create([
            'periodo_escolar_id' => (int) $datos['periodo_escolar_id'],
            'concepto_id' => ! empty($datos['concepto_id']) ? (int) $datos['concepto_id'] : null,
            'origen' => OrigenLoteFinanza::Manual,
            'tipo' => $datos['tipo'],
            'descripcion' => trim((string) $datos['descripcion']),
            'mes_correspondiente' => $datos['mes_correspondiente'] ?? null,
            'moneda' => $datos['moneda'],
            'monto_centavos' => Dinero::desdeDecimal((string) $datos['monto']),
            'fecha_emision' => $datos['fecha_emision'],
            'fecha_vencimiento' => $datos['fecha_vencimiento'],
            'alcance' => [
                'tipo' => (string) ($alcance['tipo'] ?? 'periodo'),
                'id' => isset($alcance['id']) && $alcance['id'] !== '' ? (int) $alcance['id'] : null,
                'nivel' => $alcance['nivel'] ?? null,
                'omitir_becados' => (bool) ($alcance['omitir_becados'] ?? true),
                'auto_cobrar_monedero' => (bool) ($alcance['auto_cobrar_monedero'] ?? false),
            ],
            'estado' => EstadoLoteFinanza::Pendiente,
            'solicitado_por' => $actorId,
        ]);

        GenerarLoteDeudas::dispatch($lote->id);

        return $lote->load(['periodoEscolar:id,nombre', 'concepto:id,nombre', 'solicitadoPor:id,name,username']);
    }

    public function procesarLote(DeudaLote $lote): void
    {
        $alcance = (array) ($lote->alcance ?? []);
        $inscripciones = $this->consultarInscripciones($lote->periodo_escolar_id, $alcance);
        $omitirBecados = (bool) ($alcance['omitir_becados'] ?? true);
        $autoCobrar = (bool) ($alcance['auto_cobrar_monedero'] ?? false);
        $actor = $lote->solicitadoPor;

        $lote->forceFill([
            'estado' => EstadoLoteFinanza::Procesando,
            'total_objetivo' => $inscripciones->count(),
            'creadas' => 0,
            'omitidas' => 0,
            'fallidas' => 0,
            'detalle_incidencias' => [],
            'error' => null,
        ])->save();

        if ($lote->solicitado_por !== null) {
            TrabajoActualizado::dispatch(
                userId: (int) $lote->solicitado_por,
                tipo: 'deuda_lote',
                trabajoId: (int) $lote->id,
                estado: EstadoLoteFinanza::Procesando->value,
                enCurso: true,
                resumen: ['total_objetivo' => $inscripciones->count(), 'creadas' => 0, 'omitidas' => 0, 'fallidas' => 0],
            );
        }

        $creadas = 0;
        $omitidas = 0;
        $fallidas = 0;
        $incidencias = [];
        /** @var array<int, array{cantidad: int, total_centavos: int, descripcion: string}> $resumenRepresentantes */
        $resumenRepresentantes = [];

        foreach ($inscripciones as $inscripcion) {
            $est = $inscripcion->estudiante;

            if ($omitirBecados && $est->becado) {
                $omitidas++;

                continue;
            }
            if ($this->yaFacturada($est->id, $lote->periodo_escolar_id, $lote->tipo, $lote->mes_correspondiente)) {
                $omitidas++;

                continue;
            }

            $representante = $est->representantePrincipal();
            if ($representante === null) {
                $fallidas++;
                $this->agregarIncidencia($incidencias, $est->id, $est->nombreCompleto(), __('finanzas.deuda_sin_representante'));

                continue;
            }

            try {
                $deuda = DB::transaction(fn () => $this->deudas->crearIndividual([
                    'lote_id' => $lote->id,
                    'concepto_id' => $lote->concepto_id,
                    'periodo_escolar_id' => $lote->periodo_escolar_id,
                    'estudiante_id' => $est->id,
                    'representante_id' => $representante->id,
                    'tipo' => $lote->tipo->value,
                    'descripcion' => $lote->descripcion,
                    'mes_correspondiente' => $lote->mes_correspondiente,
                    'moneda' => $lote->moneda->value,
                    'monto' => Dinero::aDecimal($lote->monto_centavos),
                    'fecha_emision' => $lote->fecha_emision->toDateString(),
                    'fecha_vencimiento' => $lote->fecha_vencimiento->toDateString(),
                    'auto_cobrar_monedero' => $autoCobrar,
                ], $actor, notificar: false));
                $creadas++;
                $repId = (int) $representante->id;
                $resumenRepresentantes[$repId] = [
                    'cantidad' => ($resumenRepresentantes[$repId]['cantidad'] ?? 0) + 1,
                    'total_centavos' => ($resumenRepresentantes[$repId]['total_centavos'] ?? 0) + (int) $deuda->monto_centavos,
                    'descripcion' => $deuda->descripcion,
                ];
            } catch (Throwable $e) {
                $fallidas++;
                $this->agregarIncidencia($incidencias, $est->id, $est->nombreCompleto(), $e->getMessage());
                Log::warning('Error al crear deuda en lote', ['lote_id' => $lote->id, 'estudiante_id' => $est->id, 'error' => $e->getMessage()]);
            }
        }

        $estadoFinal = ($fallidas > 0 && $creadas === 0 && $omitidas === 0) ? EstadoLoteFinanza::Fallido : EstadoLoteFinanza::Completado;

        $lote->forceFill([
            'estado' => $estadoFinal,
            'creadas' => $creadas,
            'omitidas' => $omitidas,
            'fallidas' => $fallidas,
            'detalle_incidencias' => $incidencias === [] ? null : $incidencias,
            'completado_at' => now(),
        ])->save();

        if ($resumenRepresentantes !== []) {
            $reps = User::query()->whereIn('id', array_keys($resumenRepresentantes))->whereNull('suspended_at')->get()->keyBy('id');
            foreach ($resumenRepresentantes as $repId => $info) {
                $rep = $reps->get($repId);
                if ($rep === null) {
                    continue;
                }

                $rep->notify(new DeudaCreadaNotification(
                    cantidad: $info['cantidad'],
                    moneda: $lote->moneda->value,
                    monto: Dinero::aDecimal($info['total_centavos']),
                    descripcion: $info['cantidad'] === 1 ? $info['descripcion'] : null,
                    loteId: $lote->id,
                ));
            }
        }

        if ($lote->solicitado_por !== null) {
            TrabajoActualizado::dispatch(
                userId: (int) $lote->solicitado_por,
                tipo: 'deuda_lote',
                trabajoId: (int) $lote->id,
                estado: $estadoFinal->value,
                enCurso: false,
                resumen: ['total_objetivo' => $inscripciones->count(), 'creadas' => $creadas, 'omitidas' => $omitidas, 'fallidas' => $fallidas],
            );
        }

        if ($actor !== null && ! $actor->trashed() && ! $actor->isSuspended()) {
            $esError = $estadoFinal === EstadoLoteFinanza::Fallido;
            $actor->notify(new TrabajoFinalizadoNotification(
                tipo: 'deuda_lote',
                trabajoId: (int) $lote->id,
                estado: $estadoFinal->value,
                mensaje: $esError
                    ? "El lote «{$lote->descripcion}» terminó con errores."
                    : "Lote «{$lote->descripcion}» completado: {$creadas} creadas, {$omitidas} omitidas y {$fallidas} fallidas.",
                destino: '/gedure/finanzas',
                esError: $esError,
            ));
        }
    }

    /**
     * Evalúa y encola lotes automáticos de mensualidad para el mes actual.
     *
     * @return array{encolados: list<DeudaLote>, motivo: ?string}
     */
    public function encolarMensualidadesAutomaticas(?CarbonInterface $hoy = null): array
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

    /**
     * @param  array<string, mixed>  $alcance
     * @return Collection<int, Inscripcion>
     */
    private function consultarInscripciones(int $periodoId, array $alcance): Collection
    {
        $tipoAlcance = (string) ($alcance['tipo'] ?? 'periodo');
        $alcanceId = isset($alcance['id']) && $alcance['id'] !== '' ? (int) $alcance['id'] : null;
        $nivel = isset($alcance['nivel']) && $alcance['nivel'] !== '' ? (string) $alcance['nivel'] : null;

        return Inscripcion::query()
            ->where('periodo_escolar_id', $periodoId)
            ->where('estado', EstadoInscripcion::Activa)
            ->when($tipoAlcance === 'seccion' && $alcanceId !== null, fn ($q) => $q->where('seccion_id', $alcanceId))
            ->when($tipoAlcance === 'grado' && $alcanceId !== null, fn ($q) => $q->whereHas('seccion', fn ($s) => $s->where('grado_id', $alcanceId)))
            ->when($tipoAlcance === 'plan' && $alcanceId !== null, fn ($q) => $q->whereHas('seccion.grado', fn ($g) => $g->where('plan_estudio_id', $alcanceId)))
            ->when($nivel !== null, fn ($q) => $q->whereHas('seccion.grado.planEstudio', fn ($p) => $p->where('nivel', $nivel)))
            ->with(['estudiante.representantes'])
            ->orderBy('id')
            ->get();
    }

    private function yaFacturada(int $estudianteId, int $periodoId, TipoConcepto $tipo, ?string $mes): bool
    {
        if ($tipo === TipoConcepto::Mensualidad) {
            return Deuda::query()
                ->where('estudiante_id', $estudianteId)
                ->where('periodo_escolar_id', $periodoId)
                ->where('tipo', TipoConcepto::Mensualidad->value)
                ->where('mes_correspondiente', $mes)
                ->where('estado', '!=', EstadoDeuda::Anulada->value)
                ->exists();
        }

        if ($tipo === TipoConcepto::Inscripcion) {
            return Deuda::query()
                ->where('estudiante_id', $estudianteId)
                ->where('periodo_escolar_id', $periodoId)
                ->where('tipo', TipoConcepto::Inscripcion->value)
                ->where('estado', '!=', EstadoDeuda::Anulada->value)
                ->exists();
        }

        return false;
    }

    /** @param list<array<string, mixed>> $incidencias */
    private function agregarIncidencia(array &$incidencias, int $estudianteId, string $nombre, string $motivo): void
    {
        if (count($incidencias) < self::MAX_INCIDENCIAS) {
            $incidencias[] = ['estudiante_id' => $estudianteId, 'estudiante' => $nombre, 'motivo' => $motivo];
        }
    }
}
