<?php

namespace App\Jobs\Usuarios;

use App\Enums\QueueName;
use App\Enums\Usuarios\EstadoFilaImportacion;
use App\Enums\Usuarios\EstadoImportacion;
use App\Models\Usuarios\Importacion;
use App\Services\Usuarios\Importacion\AplicadorFilaImportacion;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Throwable;

/**
 * Job de aplicación de una importación confirmada (cola `default`,
 * docs/fases/fase-1-usuarios.md §4.7): procesa las filas `valida` en trozos de
 * 100 con **una transacción por fila** delegando cada registro a
 * `AplicadorFilaImportacion`. Si una fila falla, queda `fallida` con su motivo
 * y el resto continúa.
 */
#[Queue(QueueName::Default)]
class AplicarImportacion implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public function __construct(public readonly int $importacionId) {}

    public function handle(AplicadorFilaImportacion $aplicador): void
    {
        $importacion = Importacion::with('user')->find($this->importacionId);
        if ($importacion === null || $importacion->estado !== EstadoImportacion::Aplicando) {
            return;
        }

        $opciones = is_array($importacion->opciones) ? $importacion->opciones : [];
        $actualizarExistentes = (bool) ($opciones['actualizar_existentes'] ?? false);
        $enviarActivacion = (bool) ($opciones['enviar_activacion'] ?? false);
        $actor = $importacion->user;

        $contadores = [
            'aplicadas' => 0,
            'fallidas' => 0,
            'usuarios_creados' => 0,
            'usuarios_actualizados' => 0,
            'estudiantes_creados' => 0,
            'estudiantes_actualizados' => 0,
            'vinculos_creados' => 0,
            'inscripciones_creadas' => 0,
        ];

        $importacion->filas()
            ->where('estado', EstadoFilaImportacion::Valida->value)
            ->orderBy('id')
            ->chunkById(100, function ($filas) use (
                $importacion,
                $actor,
                $actualizarExistentes,
                $enviarActivacion,
                $aplicador,
                &$contadores,
            ) {
                foreach ($filas as $fila) {
                    try {
                        $resultado = DB::transaction(fn () => $aplicador->aplicar(
                            $fila,
                            $importacion,
                            $actor,
                            $actualizarExistentes,
                            $enviarActivacion,
                        ));

                        $fila->forceFill([
                            'estado' => EstadoFilaImportacion::Aplicada,
                            'resultado' => $resultado,
                        ])->save();

                        $this->acumularResultado($contadores, $resultado);
                    } catch (Throwable $e) {
                        $mensaje = $e instanceof RuntimeException
                            ? $e->getMessage()
                            : 'No se pudo aplicar esta fila por un conflicto con los datos existentes';

                        $fila->forceFill([
                            'estado' => EstadoFilaImportacion::Fallida,
                            'errores' => ['general' => [$mensaje]],
                        ])->save();

                        $contadores['fallidas']++;
                    }
                }
            });

        $resumen = is_array($importacion->resumen) ? $importacion->resumen : [];
        $importacion->forceFill([
            'estado' => EstadoImportacion::Completada,
            'resumen' => array_merge($resumen, $contadores),
            'aplicada_at' => now(),
        ])->save();
    }

    public function failed(Throwable $e): void
    {
        $importacion = Importacion::find($this->importacionId);
        if ($importacion !== null && $importacion->estado === EstadoImportacion::Aplicando) {
            $importacion->forceFill([
                'estado' => EstadoImportacion::Fallida,
                'error' => 'Error inesperado al aplicar la importación',
            ])->save();
        }
    }

    /**
     * @param  array<string, int>  $contadores
     * @param  array<string, string>  $resultado
     */
    private function acumularResultado(array &$contadores, array $resultado): void
    {
        $contadores['aplicadas']++;

        if (($resultado['usuario'] ?? null) === 'creado') {
            $contadores['usuarios_creados']++;
        } elseif (($resultado['usuario'] ?? null) === 'actualizado') {
            $contadores['usuarios_actualizados']++;
        }

        if (($resultado['estudiante'] ?? null) === 'creado') {
            $contadores['estudiantes_creados']++;
        } elseif (($resultado['estudiante'] ?? null) === 'actualizado') {
            $contadores['estudiantes_actualizados']++;
        }

        if (($resultado['vinculo'] ?? null) === 'creado') {
            $contadores['vinculos_creados']++;
        }

        if (($resultado['inscripcion'] ?? null) === 'creada') {
            $contadores['inscripciones_creadas']++;
        }
    }
}
