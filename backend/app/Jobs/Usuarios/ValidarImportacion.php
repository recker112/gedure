<?php

namespace App\Jobs\Usuarios;

use App\Enums\QueueName;
use App\Enums\Usuarios\EstadoImportacion;
use App\Events\Comunicacion\TrabajoActualizado;
use App\Models\Usuarios\Importacion;
use App\Models\Usuarios\ImportacionFila;
use App\Notifications\Sistema\TrabajoFinalizadoNotification;
use App\Services\Usuarios\Importacion\EvaluadorImportacion;
use App\Services\Usuarios\Importacion\LectorArchivoImportacion;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * Job de validación de una importación (cola `default`,
 * docs/fases/fase-1-usuarios.md §4.7): coordina la lectura en streaming
 * (`LectorArchivoImportacion`), la evaluación por fila y entre filas
 * (`EvaluadorImportacion`) y la persistencia en `importacion_filas` + `resumen`
 * sin modificar usuarios ni estudiantes.
 */
#[Queue(QueueName::Default)]
class ValidarImportacion implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public function __construct(public readonly int $importacionId) {}

    public function handle(LectorArchivoImportacion $lector, EvaluadorImportacion $evaluador): void
    {
        $importacion = Importacion::find($this->importacionId);
        if ($importacion === null || $importacion->estado !== EstadoImportacion::Validando) {
            return;
        }

        $ruta = is_string($importacion->archivo) && $importacion->archivo !== ''
            ? Storage::disk('local')->path($importacion->archivo)
            : '';

        if ($ruta === '' || ! is_file($ruta)) {
            $this->marcarFallida($importacion, __('usuarios.importacion.archivo_ilegible'));

            return;
        }

        $maxFilas = (int) config('usuarios.importacion.max_filas', 3000);

        try {
            $lectura = $lector->leer($ruta, $importacion->tipo, $maxFilas);
        } catch (Throwable) {
            $this->marcarFallida($importacion, __('usuarios.importacion.archivo_ilegible'));

            return;
        }

        if ($lectura['error'] !== null) {
            $this->marcarFallida($importacion, $lectura['error']);

            return;
        }

        if ($lectura['filas'] === []) {
            $this->marcarFallida($importacion, __('usuarios.importacion.archivo_vacio'));

            return;
        }

        $evaluadas = $evaluador->evaluar($importacion->tipo, $lectura['filas']);

        // Limpia filas previas en caso de reintento
        $importacion->filas()->delete();

        $ahora = now();
        foreach (array_chunk($evaluadas['filas'], 200) as $lote) {
            ImportacionFila::insert(array_map(fn (array $f) => [
                'importacion_id' => $importacion->id,
                'numero' => $f['numero'],
                'datos' => json_encode($f['datos'], JSON_UNESCAPED_UNICODE),
                'estado' => $f['estado']->value,
                'errores' => $f['errores'] !== [] ? json_encode($f['errores'], JSON_UNESCAPED_UNICODE) : null,
                'resultado' => null,
                'created_at' => $ahora,
                'updated_at' => $ahora,
            ], $lote));
        }

        $resumen = $evaluadas['resumen'];
        $resumen['avisos'] = $lectura['desconocidas'];

        $importacion->forceFill([
            'estado' => EstadoImportacion::Validada,
            'resumen' => $resumen,
            'error' => null,
            'validada_at' => now(),
        ])->save();

        $this->emitirEvento($importacion, false);
    }

    public function failed(Throwable $e): void
    {
        $importacion = Importacion::find($this->importacionId);
        if ($importacion !== null && $importacion->estado === EstadoImportacion::Validando) {
            $this->marcarFallida($importacion, __('usuarios.importacion.archivo_ilegible'));
        }
    }

    private function marcarFallida(Importacion $importacion, string $mensaje): void
    {
        $importacion->forceFill([
            'estado' => EstadoImportacion::Fallida,
            'error' => $mensaje,
        ])->save();

        $this->emitirEvento($importacion, false);
        $this->notificarUsuario(
            $importacion,
            "La validación de «{$importacion->nombre_original}» falló: {$mensaje}",
            true,
        );
    }

    private function emitirEvento(Importacion $importacion, bool $enCurso): void
    {
        if ($importacion->user_id === null) {
            return;
        }

        TrabajoActualizado::dispatch(
            userId: (int) $importacion->user_id,
            tipo: 'importacion',
            trabajoId: (int) $importacion->id,
            estado: $importacion->estado->value,
            enCurso: $enCurso,
            resumen: is_array($importacion->resumen) ? $importacion->resumen : [],
        );
    }

    private function notificarUsuario(Importacion $importacion, string $mensaje, bool $esError): void
    {
        $usuario = $importacion->user;
        if ($usuario === null || $usuario->trashed() || $usuario->isSuspended()) {
            return;
        }

        $usuario->notify(new TrabajoFinalizadoNotification(
            tipo: 'importacion',
            trabajoId: (int) $importacion->id,
            estado: $importacion->estado->value,
            mensaje: $mensaje,
            destino: '/gedure/usuarios/importar',
            esError: $esError,
        ));
    }
}
