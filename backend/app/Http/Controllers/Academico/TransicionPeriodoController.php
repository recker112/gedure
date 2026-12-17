<?php

namespace App\Http\Controllers\Academico;

use App\Http\Controllers\Controller;
use App\Http\Requests\Academico\Periodos\EjecutarTransicionRequest;
use App\Http\Requests\Academico\Periodos\PreviewTransicionRequest;
use App\Models\Academico\PeriodoEscolar;
use App\Services\Academico\TransicionPeriodoService;
use Illuminate\Http\JsonResponse;

/**
 * Transición de periodo escolar (`/api/v1/academico/periodos/{id}/transicion`,
 * docs/fases/fase-2-academico.md §4.1).
 */
class TransicionPeriodoController extends Controller
{
    public function __construct(private readonly TransicionPeriodoService $transicion) {}

    /** `GET /academico/periodos/{id}/transicion`: previsualización de promoción/egreso. */
    public function preview(PreviewTransicionRequest $request): JsonResponse
    {
        $destino = PeriodoEscolar::findOrFail($request->integer('periodo_destino_id'));

        return response()->json([
            'status' => 200,
            'data' => $this->transicion->previsualizar($request->target(), $destino),
        ]);
    }

    /** `POST /academico/periodos/{id}/transicion`: ejecuta las decisiones en forma idempotente. */
    public function ejecutar(EjecutarTransicionRequest $request): JsonResponse
    {
        $destino = PeriodoEscolar::findOrFail($request->integer('periodo_destino_id'));

        $resultado = $this->transicion->ejecutar(
            $request->target(),
            $destino,
            $request->validated('decisiones'),
            $request->user(),
        );

        return response()->json([
            'status' => 200,
            'msg' => $resultado['msg'],
            'data' => [
                'processed' => $resultado['processed'],
                'skipped' => $resultado['skipped'],
                'failed' => $resultado['failed'],
                'advertencias' => $resultado['advertencias'],
            ],
        ]);
    }
}
