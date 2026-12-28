<?php

namespace App\Jobs\Documentos;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Documentos\EstadoLoteDocumento;
use App\Enums\QueueName;
use App\Events\Comunicacion\TrabajoActualizado;
use App\Models\Academico\Inscripcion;
use App\Models\Documentos\BoletaLote;
use App\Models\Documentos\ConfiguracionPlantel;
use App\Notifications\Sistema\TrabajoFinalizadoNotification;
use App\Services\Documentos\GeneradorBoletaPdf;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Job de generación masiva de boletas PDF para una sección en la cola `default`
 * (docs/fases/fase-4-documentos.md §4.1 y docs/backend/colas.md).
 *
 * Procesa las inscripciones activas de una en una para mantener el uso de CPU y
 * RAM controlado en el VPS.
 */
#[Queue(QueueName::Default)]
class GenerarBoletasSeccion implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 300;

    public function __construct(public readonly int $loteId) {}

    public function handle(GeneradorBoletaPdf $generador): void
    {
        $lote = BoletaLote::query()->with(['solicitadoPor'])->find($this->loteId);
        if ($lote === null || $lote->estado !== EstadoLoteDocumento::Pendiente) {
            return;
        }

        $actor = $lote->solicitadoPor;
        if ($actor === null) {
            $lote->forceFill([
                'estado' => EstadoLoteDocumento::Fallido,
                'error' => __('documentos.lote_sin_actor'),
                'completado_at' => now(),
            ])->save();

            return;
        }

        $inscripciones = Inscripcion::query()
            ->select('inscripciones.*')
            ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
            ->where('inscripciones.seccion_id', $lote->seccion_id)
            ->where('inscripciones.estado', EstadoInscripcion::Activa)
            ->with([
                'estudiante',
                'periodoEscolar.lapsos',
                'seccion.grado.planEstudio',
                'seccion.grado.pensum.materia',
                'seccion.docenteGuia:id,name',
                'notasLapso',
                'revisionesFinales',
                'materiasPendientes.materia',
                'materiasPendientes.evaluaciones',
                'calificacionFinalPrimaria',
            ])
            ->orderByRaw('inscripciones.numero_lista IS NULL')
            ->orderBy('inscripciones.numero_lista')
            ->orderBy('estudiantes.apellidos')
            ->orderBy('estudiantes.nombres')
            ->get();

        $lote->forceFill([
            'estado' => EstadoLoteDocumento::Procesando,
            'total' => $inscripciones->count(),
            'procesadas' => 0,
            'fallidas' => 0,
            'error' => null,
        ])->save();

        TrabajoActualizado::dispatch(
            userId: (int) $actor->id,
            tipo: 'boleta_lote',
            trabajoId: (int) $lote->id,
            estado: EstadoLoteDocumento::Procesando->value,
            enCurso: true,
            resumen: ['total' => $inscripciones->count(), 'procesadas' => 0, 'fallidas' => 0],
        );

        $plantel = ConfiguracionPlantel::actual();
        $procesadas = 0;
        $fallidas = 0;
        $ultimoError = null;

        foreach ($inscripciones as $inscripcion) {
            try {
                $generador->generar(
                    $inscripcion,
                    $lote->lapso_hasta,
                    $actor,
                    $lote->observacion,
                    $lote->publicar_al_terminar,
                    $plantel,
                );
                $procesadas++;
            } catch (Throwable $e) {
                $fallidas++;
                $ultimoError = $e->getMessage();
                Log::warning('Error al generar boleta PDF en lote', [
                    'lote_id' => $lote->id,
                    'inscripcion_id' => $inscripcion->id,
                    'error' => $e->getMessage(),
                ]);
            }

            $lote->forceFill([
                'procesadas' => $procesadas,
                'fallidas' => $fallidas,
            ])->save();

            if (($procesadas + $fallidas) % 5 === 0) {
                TrabajoActualizado::dispatch(
                    userId: (int) $actor->id,
                    tipo: 'boleta_lote',
                    trabajoId: (int) $lote->id,
                    estado: EstadoLoteDocumento::Procesando->value,
                    enCurso: true,
                    resumen: ['total' => $inscripciones->count(), 'procesadas' => $procesadas, 'fallidas' => $fallidas],
                );
            }
        }

        $estadoFinal = ($fallidas > 0 && $procesadas === 0)
            ? EstadoLoteDocumento::Fallido
            : EstadoLoteDocumento::Completado;

        $lote->forceFill([
            'estado' => $estadoFinal,
            'procesadas' => $procesadas,
            'fallidas' => $fallidas,
            'error' => $ultimoError,
            'completado_at' => now(),
        ])->save();

        TrabajoActualizado::dispatch(
            userId: (int) $actor->id,
            tipo: 'boleta_lote',
            trabajoId: (int) $lote->id,
            estado: $estadoFinal->value,
            enCurso: false,
            resumen: ['total' => $inscripciones->count(), 'procesadas' => $procesadas, 'fallidas' => $fallidas],
        );

        if (! $actor->trashed() && ! $actor->isSuspended()) {
            $esError = $estadoFinal === EstadoLoteDocumento::Fallido;
            $actor->notify(new TrabajoFinalizadoNotification(
                tipo: 'boleta_lote',
                trabajoId: (int) $lote->id,
                estado: $estadoFinal->value,
                mensaje: $esError
                    ? 'El lote de generación de boletas finalizó con errores.'
                    : "Lote de boletas completado: {$procesadas} generadas y {$fallidas} fallidas.",
                destino: '/gedure/documentos/boletas',
                esError: $esError,
            ));
        }
    }

    public function failed(Throwable $exception): void
    {
        $lote = BoletaLote::query()->with('solicitadoPor')->find($this->loteId);
        if ($lote === null) {
            return;
        }

        $lote->forceFill([
            'estado' => EstadoLoteDocumento::Fallido,
            'error' => $exception->getMessage(),
            'completado_at' => now(),
        ])->save();

        if ($lote->solicitado_por !== null) {
            TrabajoActualizado::dispatch(
                userId: (int) $lote->solicitado_por,
                tipo: 'boleta_lote',
                trabajoId: (int) $lote->id,
                estado: EstadoLoteDocumento::Fallido->value,
                enCurso: false,
            );
        }

        $actor = $lote->solicitadoPor;
        if ($actor !== null && ! $actor->trashed() && ! $actor->isSuspended()) {
            $actor->notify(new TrabajoFinalizadoNotification(
                tipo: 'boleta_lote',
                trabajoId: (int) $lote->id,
                estado: EstadoLoteDocumento::Fallido->value,
                mensaje: 'El lote de generación de boletas terminó con error inesperado.',
                destino: '/gedure/documentos/boletas',
                esError: true,
            ));
        }
    }
}
