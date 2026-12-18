<?php

namespace App\Http\Controllers\Notas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Notas\Cuaderno\EvaluacionParcialTargetRequest;
use App\Http\Requests\Notas\Cuaderno\GuardarCalificacionesParcialesRequest;
use App\Http\Requests\Notas\Cuaderno\StoreEvaluacionParcialRequest;
use App\Http\Requests\Notas\Cuaderno\UpdateEvaluacionParcialRequest;
use App\Http\Requests\Notas\Cuaderno\VolcarCuadernoRequest;
use App\Http\Requests\Notas\PlanillaTargetRequest;
use App\Http\Resources\Notas\EvaluacionParcialResource;
use App\Models\Notas\NotaLapso;
use App\Services\Notas\CuadernoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

/**
 * Cuaderno de evaluaciones parciales opcional
 * (`/api/v1/notas/cuaderno`, docs/fases/fase-3-notas.md §4.2).
 */
class CuadernoController extends Controller
{
    public function __construct(private readonly CuadernoService $cuaderno) {}

    /** `GET /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}` */
    public function show(PlanillaTargetRequest $request): JsonResponse
    {
        Gate::forUser($request->user())->authorize('verPlanilla', [
            NotaLapso::class,
            $request->seccion(),
            $request->materia(),
        ]);

        return response()->json([
            'status' => 200,
            'data' => $this->cuaderno->ver(
                $request->user(),
                $request->seccion(),
                $request->materia(),
                $request->lapso(),
            ),
        ]);
    }

    /** `POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/evaluaciones` (201) */
    public function storeEvaluacion(StoreEvaluacionParcialRequest $request): JsonResponse
    {
        Gate::forUser($request->user())->authorize('cargarPlanilla', [
            NotaLapso::class,
            $request->seccion(),
            $request->materia(),
        ]);

        $evaluacion = $this->cuaderno->crearEvaluacion(
            $request->user(),
            $request->seccion(),
            $request->materia(),
            $request->lapso(),
            $request->validated(),
        );

        return response()->json([
            'status' => 201,
            'msg' => __('notas.evaluacion_creada'),
            'data' => EvaluacionParcialResource::make($evaluacion)->resolve(),
        ], 201);
    }

    /** `PATCH /notas/cuaderno/evaluaciones/{id}` */
    public function updateEvaluacion(UpdateEvaluacionParcialRequest $request): JsonResponse
    {
        $evaluacion = $request->target();

        Gate::forUser($request->user())->authorize('cargarPlanilla', [
            NotaLapso::class,
            $evaluacion->seccion,
            $evaluacion->materia,
        ]);

        $actualizada = $this->cuaderno->actualizarEvaluacion($evaluacion, $request->validated());

        return response()->json([
            'status' => 200,
            'msg' => __('notas.evaluacion_actualizada'),
            'data' => EvaluacionParcialResource::make($actualizada)->resolve(),
        ]);
    }

    /** `DELETE /notas/cuaderno/evaluaciones/{id}` */
    public function destroyEvaluacion(EvaluacionParcialTargetRequest $request): JsonResponse
    {
        $evaluacion = $request->target();

        Gate::forUser($request->user())->authorize('cargarPlanilla', [
            NotaLapso::class,
            $evaluacion->seccion,
            $evaluacion->materia,
        ]);

        $this->cuaderno->eliminarEvaluacion($evaluacion);

        return response()->json([
            'status' => 200,
            'msg' => __('notas.evaluacion_eliminada'),
        ]);
    }

    /** `PUT /notas/cuaderno/evaluaciones/{id}/calificaciones` */
    public function guardarCalificaciones(GuardarCalificacionesParcialesRequest $request): JsonResponse
    {
        $evaluacion = $request->target();

        Gate::forUser($request->user())->authorize('cargarPlanilla', [
            NotaLapso::class,
            $evaluacion->seccion,
            $evaluacion->materia,
        ]);

        $resumen = $this->cuaderno->guardarCalificaciones(
            $request->user(),
            $evaluacion,
            $request->validated('calificaciones'),
        );

        return response()->json([
            'status' => 200,
            'msg' => __('notas.calificaciones_guardadas'),
            'data' => $resumen,
        ]);
    }

    /** `POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/volcar` */
    public function volcar(VolcarCuadernoRequest $request): JsonResponse
    {
        Gate::forUser($request->user())->authorize('cargarPlanilla', [
            NotaLapso::class,
            $request->seccion(),
            $request->materia(),
        ]);

        $resumen = $this->cuaderno->volcarAlLapso(
            $request->user(),
            $request->seccion(),
            $request->materia(),
            $request->lapso(),
            $request->validated('inscripcion_ids'),
            $request->boolean('tratar_vacias_como_cero', false),
        );

        return response()->json([
            'status' => 200,
            'msg' => __('notas.cuaderno_volcado'),
            'data' => $resumen,
        ]);
    }
}
