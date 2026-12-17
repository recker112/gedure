<?php

namespace App\Http\Controllers\Academico;

use App\Http\Controllers\Controller;
use App\Http\Requests\Academico\Periodos\LapsoTargetRequest;
use App\Http\Requests\Academico\Periodos\UpdateLapsoRequest;
use App\Http\Resources\Academico\LapsoResource;
use App\Services\Academico\LapsoService;
use Illuminate\Http\JsonResponse;

/**
 * Lapsos de un periodo escolar (`/api/v1/academico/lapsos`,
 * docs/fases/fase-2-academico.md §4.1).
 */
class LapsoController extends Controller
{
    public function __construct(private readonly LapsoService $lapsos) {}

    /** `PATCH /academico/lapsos/{id}`. */
    public function update(UpdateLapsoRequest $request): JsonResponse
    {
        $lapso = $this->lapsos->actualizar($request->target(), $request->validated());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.lapso_actualizado'),
            'data' => LapsoResource::make($lapso)->resolve(),
        ]);
    }

    /** `POST /academico/lapsos/{id}/activar`. */
    public function activar(LapsoTargetRequest $request): JsonResponse
    {
        $lapso = $this->lapsos->activar($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.lapso_activado'),
            'data' => LapsoResource::make($lapso)->resolve(),
        ]);
    }

    /** `POST /academico/lapsos/{id}/abrir-carga`. */
    public function abrirCarga(LapsoTargetRequest $request): JsonResponse
    {
        $lapso = $this->lapsos->abrirCarga($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.lapso_carga_abierta'),
            'data' => LapsoResource::make($lapso)->resolve(),
        ]);
    }

    /** `POST /academico/lapsos/{id}/cerrar-carga`. */
    public function cerrarCarga(LapsoTargetRequest $request): JsonResponse
    {
        $lapso = $this->lapsos->cerrarCarga($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.lapso_carga_cerrada'),
            'data' => LapsoResource::make($lapso)->resolve(),
        ]);
    }

    /** `POST /academico/lapsos/{id}/cerrar`. */
    public function cerrar(LapsoTargetRequest $request): JsonResponse
    {
        $lapso = $this->lapsos->cerrar($request->target(), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.lapso_cerrado'),
            'data' => LapsoResource::make($lapso)->resolve(),
        ]);
    }
}
