<?php

namespace App\Http\Controllers\Academico;

use App\Http\Controllers\Controller;
use App\Http\Requests\Academico\Inscripciones\MateriaPendienteTargetRequest;
use App\Http\Requests\Academico\Inscripciones\StoreMateriaPendienteRequest;
use App\Http\Requests\Academico\Inscripciones\UpdateMateriaPendienteRequest;
use App\Http\Resources\Academico\MateriaPendienteResource;
use App\Services\Academico\MateriaPendienteService;
use Illuminate\Http\JsonResponse;

/**
 * Materias pendientes de Media Técnica
 * (`/api/v1/academico/inscripciones/{id}/materias-pendientes` y
 * `/api/v1/academico/materias-pendientes/{id}`, docs/fases/fase-2-academico.md §4.3).
 */
class MateriaPendienteController extends Controller
{
    public function __construct(private readonly MateriaPendienteService $pendientes) {}

    /** `POST /academico/inscripciones/{id}/materias-pendientes` (201). */
    public function store(StoreMateriaPendienteRequest $request): JsonResponse
    {
        $resultado = $this->pendientes->crear($request->target(), $request->validated());
        $pendiente = $resultado['materia_pendiente']->load(['materia', 'gradoOrigen']);

        return response()->json([
            'status' => 201,
            'msg' => __('academico.materia_pendiente_creada'),
            'data' => MateriaPendienteResource::make($pendiente)->resolve(),
            'advertencias' => $resultado['advertencias'],
        ], 201);
    }

    /** `PATCH /academico/materias-pendientes/{id}`. */
    public function update(UpdateMateriaPendienteRequest $request): JsonResponse
    {
        $pendiente = $this->pendientes->actualizar($request->target(), $request->validated());
        $pendiente->load(['materia', 'gradoOrigen']);

        return response()->json([
            'status' => 200,
            'msg' => __('academico.materia_pendiente_actualizada'),
            'data' => MateriaPendienteResource::make($pendiente)->resolve(),
        ]);
    }

    /** `DELETE /academico/materias-pendientes/{id}`. */
    public function destroy(MateriaPendienteTargetRequest $request): JsonResponse
    {
        $this->pendientes->eliminar($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.materia_pendiente_eliminada'),
        ]);
    }
}
