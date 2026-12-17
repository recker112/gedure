<?php

namespace App\Http\Controllers\Academico;

use App\Http\Controllers\Controller;
use App\Http\Requests\Academico\Planes\GradoTargetRequest;
use App\Http\Requests\Academico\Planes\PlanEstudioTargetRequest;
use App\Http\Requests\Academico\Planes\StoreGradoRequest;
use App\Http\Requests\Academico\Planes\SyncPensumRequest;
use App\Http\Requests\Academico\Planes\UpdateGradoRequest;
use App\Http\Resources\Academico\GradoResource;
use App\Http\Resources\Academico\PensumMateriaResource;
use App\Services\Academico\GradoService;
use Illuminate\Http\JsonResponse;

/**
 * Grados de un plan de estudio y su pensum
 * (docs/fases/fase-2-academico.md §4.2).
 */
class GradoController extends Controller
{
    public function __construct(private readonly GradoService $grados) {}

    /** `POST /academico/planes-estudio/{id}/grados` (201). */
    public function store(StoreGradoRequest $request): JsonResponse
    {
        $grado = $this->grados->crear($request->target(), $request->validated());
        $grado->loadCount('pensum');

        return response()->json([
            'status' => 201,
            'msg' => __('academico.grado_creado'),
            'data' => GradoResource::make($grado)->resolve(),
        ], 201);
    }

    /** `POST /academico/planes-estudio/{id}/grados/plantilla` (201). */
    public function plantilla(PlanEstudioTargetRequest $request): JsonResponse
    {
        $creados = $this->grados->crearPlantilla($request->target());

        return response()->json([
            'status' => 201,
            'msg' => __('academico.grados_plantilla_creados'),
            'data' => GradoResource::collection($creados)->resolve(),
        ], 201);
    }

    /** `PATCH /academico/grados/{id}`. */
    public function update(UpdateGradoRequest $request): JsonResponse
    {
        $grado = $this->grados->actualizar($request->target(), $request->validated());
        $grado->loadCount('pensum');

        return response()->json([
            'status' => 200,
            'msg' => __('academico.grado_actualizado'),
            'data' => GradoResource::make($grado)->resolve(),
        ]);
    }

    /** `DELETE /academico/grados/{id}`. */
    public function destroy(GradoTargetRequest $request): JsonResponse
    {
        $this->grados->eliminar($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.grado_eliminado'),
        ]);
    }

    /** `PUT /academico/grados/{id}/pensum`: sincroniza las materias del grado. */
    public function syncPensum(SyncPensumRequest $request): JsonResponse
    {
        $pensum = $this->grados->sincronizarPensum($request->target(), $request->validated('materias'));

        return response()->json([
            'status' => 200,
            'msg' => __('academico.pensum_actualizado'),
            'data' => PensumMateriaResource::collection($pensum)->resolve(),
        ]);
    }
}
