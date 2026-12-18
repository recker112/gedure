<?php

namespace App\Jobs\Documentos;

use App\Enums\Documentos\EstadoLoteDocumento;
use App\Enums\Documentos\TipoDocumentoOficial;
use App\Enums\QueueName;
use App\Models\Documentos\DocumentoEmitido;
use App\Services\Documentos\Oficiales\ResumenFinalGenerator;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\Queue;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Job de generación en cola (`default`) de documentos oficiales extensos por
 * sección (Resumen Final de Evaluación en `.docx`,
 * docs/fases/fase-4-documentos.md §5.1 y docs/backend/colas.md).
 */
#[Queue(QueueName::Default)]
class GenerarDocumentoOficial implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 180;

    public function __construct(public readonly int $documentoId) {}

    public function handle(ResumenFinalGenerator $resumenFinal): void
    {
        $doc = DocumentoEmitido::query()
            ->with(['seccion', 'plantilla'])
            ->find($this->documentoId);

        if ($doc === null || $doc->estado !== EstadoLoteDocumento::Pendiente) {
            return;
        }

        $doc->forceFill([
            'estado' => EstadoLoteDocumento::Procesando,
            'error' => null,
        ])->save();

        try {
            if ($doc->tipo !== TipoDocumentoOficial::ResumenFinal || $doc->seccion === null || $doc->plantilla === null) {
                throw new \RuntimeException(__('documentos.oficial_parametros_invalidos'));
            }

            $params = is_array($doc->parametros) ? $doc->parametros : [];
            $tipoEval = (string) ($params['tipo_evaluacion'] ?? 'final');
            $mesAno = isset($params['mes_ano']) && is_string($params['mes_ano']) ? $params['mes_ano'] : null;

            $ruta = $resumenFinal->generar($doc, $doc->seccion, $doc->plantilla, $tipoEval, $mesAno);

            $doc->forceFill([
                'estado' => EstadoLoteDocumento::Completado,
                'archivo' => $ruta,
                'emitido_at' => now(),
                'error' => null,
            ])->save();
        } catch (Throwable $e) {
            Log::warning('Error al generar documento oficial en cola', [
                'documento_id' => $doc->id,
                'tipo' => $doc->tipo->value,
                'error' => $e->getMessage(),
            ]);

            $doc->forceFill([
                'estado' => EstadoLoteDocumento::Fallido,
                'error' => $e->getMessage(),
            ])->save();
        }
    }

    public function failed(Throwable $exception): void
    {
        $doc = DocumentoEmitido::query()->find($this->documentoId);
        if ($doc === null) {
            return;
        }

        $doc->forceFill([
            'estado' => EstadoLoteDocumento::Fallido,
            'error' => $exception->getMessage(),
        ])->save();
    }
}
