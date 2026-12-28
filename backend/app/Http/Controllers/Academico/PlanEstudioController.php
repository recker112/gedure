<?php

namespace App\Http\Controllers\Academico;

use App\Http\Controllers\Controller;
use App\Http\Requests\Academico\Planes\IndexPlanesRequest;
use App\Http\Requests\Academico\Planes\PlanEstudioTargetRequest;
use App\Http\Requests\Academico\Planes\StorePlanEstudioRequest;
use App\Http\Requests\Academico\Planes\UpdatePlanEstudioRequest;
use App\Http\Resources\Academico\PlanEstudioResource;
use App\Models\Academico\PlanEstudio;
use App\Services\Academico\PlanEstudioService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

/**
 * Planes de estudio (`/api/v1/academico/planes-estudio`,
 * docs/fases/fase-2-academico.md §4.2).
 */
class PlanEstudioController extends Controller
{
    public function __construct(private readonly PlanEstudioService $planes) {}

    /** `GET /academico/planes-estudio`: con sus grados ordenados y `pensum_count`. */
    public function index(IndexPlanesRequest $request): JsonResponse
    {
        $nivel = $request->validated('nivel');
        $activo = $request->validated('activo');

        $planes = PlanEstudio::query()
            ->when($nivel !== null && $nivel !== '', fn (Builder $q) => $q->where('nivel', $nivel))
            ->when($activo !== null, fn (Builder $q) => $q->where('activo', (bool) $activo))
            ->with(['grados' => fn ($q) => $q->withCount('pensum')])
            ->orderByDesc('nivel')
            ->orderBy('nombre')
            ->get();

        return response()->json([
            'status' => 200,
            'data' => PlanEstudioResource::collection($planes)->resolve(),
        ]);
    }

    /** `GET /academico/planes-estudio/{id}`: con grados y pensum completo. */
    public function show(int $id): JsonResponse
    {
        $plan = PlanEstudio::query()
            ->with(['grados.pensum.materia'])
            ->find($id) ?? abort(response()->json([
                'status' => 404,
                'msg' => __('academico.plan_no_encontrado'),
            ], 404));

        return response()->json([
            'status' => 200,
            'data' => PlanEstudioResource::make($plan)->resolve(),
        ]);
    }

    /** `POST /academico/planes-estudio` (201). */
    public function store(StorePlanEstudioRequest $request): JsonResponse
    {
        $plan = $this->planes->crear($request->validated());
        $plan->load(['grados' => fn ($q) => $q->withCount('pensum')]);

        return response()->json([
            'status' => 201,
            'msg' => __('academico.plan_creado'),
            'data' => PlanEstudioResource::make($plan)->resolve(),
        ], 201);
    }

    /** `PATCH /academico/planes-estudio/{id}`. */
    public function update(UpdatePlanEstudioRequest $request): JsonResponse
    {
        $plan = $this->planes->actualizar($request->target(), $request->validated());
        $plan->load(['grados' => fn ($q) => $q->withCount('pensum')]);

        return response()->json([
            'status' => 200,
            'msg' => __('academico.plan_actualizado'),
            'data' => PlanEstudioResource::make($plan)->resolve(),
        ]);
    }

    /** `DELETE /academico/planes-estudio/{id}`. */
    public function destroy(PlanEstudioTargetRequest $request): JsonResponse
    {
        $this->planes->eliminar($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.plan_eliminado'),
        ]);
    }
}
