<?php

namespace App\Http\Controllers\Notas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Notas\GuardarFinalPrimariaRequest;
use App\Http\Requests\Notas\GuardarRevisionRequest;
use App\Http\Requests\Notas\SeccionNotasTargetRequest;
use App\Http\Requests\Notas\StoreEvaluacionPendienteRequest;
use App\Models\Notas\NotaLapso;
use App\Services\Notas\CierreAcademicoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

/**
 * Evaluaciones de revisión, momentos de materias pendientes y calificación
 * final anual de Primaria (`/api/v1/notas`, docs/fases/fase-3-notas.md §4.3).
 */
class CierreNotasController extends Controller
{
    public function __construct(private readonly CierreAcademicoService $cierre) {}

    /** `GET /notas/secciones/{seccionId}/revisiones` */
    public function revisiones(SeccionNotasTargetRequest $request): JsonResponse
    {
        return response()->json([
            'status' => 200,
            'data' => $this->cierre->listarRevisiones($request->seccion()),
        ]);
    }

    /** `PUT /notas/inscripciones/{inscripcionId}/materias/{materiaId}/revision` */
    public function guardarRevision(GuardarRevisionRequest $request): JsonResponse
    {
        $revision = $this->cierre->guardarRevision(
            $request->user(),
            $request->inscripcion(),
            $request->materia(),
            $request->validated(),
        );

        return response()->json([
            'status' => 200,
            'msg' => __('notas.revision_guardada'),
            'data' => [
                'id' => $revision->id,
                'inscripcion_id' => $revision->inscripcion_id,
                'materia_id' => $revision->materia_id,
                'forma' => $revision->forma,
                'nota_numerica' => $revision->nota_numerica,
                'fecha' => $revision->fecha?->toDateString(),
                'observaciones' => $revision->observaciones,
            ],
        ]);
    }

    /** `POST /notas/materias-pendientes/{id}/evaluaciones` (201) */
    public function registrarPendiente(StoreEvaluacionPendienteRequest $request): JsonResponse
    {
        $res = $this->cierre->registrarEvaluacionPendiente(
            $request->user(),
            $request->target(),
            $request->validated(),
        );

        $ev = $res['evaluacion'];
        $mp = $res['materia_pendiente'];

        return response()->json([
            'status' => 201,
            'msg' => __('notas.pendiente_evaluacion_registrada'),
            'data' => [
                'evaluacion' => [
                    'id' => $ev->id,
                    'materia_pendiente_id' => $ev->materia_pendiente_id,
                    'momento' => $ev->momento,
                    'nota_numerica' => $ev->nota_numerica,
                    'fecha' => $ev->fecha?->toDateString(),
                    'observaciones' => $ev->observaciones,
                ],
                'materia_pendiente' => [
                    'id' => $mp->id,
                    'estado' => $mp->estado->value,
                    'resuelta_at' => $mp->resuelta_at?->toJSON(),
                ],
            ],
        ], 201);
    }

    /** `GET /notas/secciones/{seccionId}/final-primaria` */
    public function finalPrimaria(SeccionNotasTargetRequest $request): JsonResponse
    {
        Gate::forUser($request->user())->authorize('verSeccion', [NotaLapso::class, $request->seccion()]);

        return response()->json([
            'status' => 200,
            'data' => $this->cierre->listarFinalPrimaria($request->user(), $request->seccion()),
        ]);
    }

    /** `PUT /notas/secciones/{seccionId}/final-primaria` */
    public function guardarFinalPrimaria(GuardarFinalPrimariaRequest $request): JsonResponse
    {
        Gate::forUser($request->user())->authorize('confirmarFinalPrimaria', [NotaLapso::class, $request->seccion()]);

        $resumen = $this->cierre->guardarFinalPrimaria(
            $request->user(),
            $request->seccion(),
            $request->validated('calificaciones'),
        );

        return response()->json([
            'status' => 200,
            'msg' => $resumen['saved'] > 0 ? __('notas.final_primaria_guardada') : __('notas.notas_sin_cambios'),
            'data' => $resumen,
        ]);
    }
}
