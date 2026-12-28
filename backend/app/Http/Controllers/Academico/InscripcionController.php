<?php

namespace App\Http\Controllers\Academico;

use App\Enums\Academico\EstadoInscripcion;
use App\Http\Controllers\Controller;
use App\Http\Requests\Academico\Inscripciones\IndexInscripcionesRequest;
use App\Http\Requests\Academico\Inscripciones\InscripcionTargetRequest;
use App\Http\Requests\Academico\Inscripciones\StoreInscripcionesRequest;
use App\Http\Requests\Academico\Inscripciones\UpdateInscripcionRequest;
use App\Http\Requests\Academico\Secciones\SeccionTargetRequest;
use App\Http\Resources\Academico\InscripcionResource;
use App\Models\Academico\Inscripcion;
use App\Services\Academico\InscripcionService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

/**
 * Inscripciones de estudiantes en secciones (`/api/v1/academico/secciones/{id}/inscripciones`
 * y `/api/v1/academico/inscripciones/{id}`, docs/fases/fase-2-academico.md §4.3).
 */
class InscripcionController extends Controller
{
    public function __construct(private readonly InscripcionService $inscripciones) {}

    /**
     * `GET /academico/secciones/{id}/inscripciones`: exige `SeccionPolicy::view`.
     * Por defecto solo `activa`; `estado=todos` devuelve todas.
     */
    public function index(IndexInscripcionesRequest $request): JsonResponse
    {
        $seccion = $request->target();
        Gate::forUser($request->user())->authorize('view', $seccion);

        $estado = $request->validated('estado') ?? EstadoInscripcion::Activa->value;

        $inscripciones = Inscripcion::query()
            ->select('inscripciones.*')
            ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
            ->where('inscripciones.seccion_id', $seccion->id)
            ->when($estado !== 'todos', fn (Builder $q) => $q->where('inscripciones.estado', $estado))
            ->with(['estudiante', 'materiasPendientes.materia', 'materiasPendientes.gradoOrigen'])
            ->orderByRaw('inscripciones.numero_lista IS NULL')
            ->orderBy('inscripciones.numero_lista')
            ->orderBy('estudiantes.apellidos')
            ->orderBy('estudiantes.nombres')
            ->get();

        return response()->json([
            'status' => 200,
            'data' => InscripcionResource::collection($inscripciones)->resolve(),
        ]);
    }

    /**
     * `POST /academico/secciones/{id}/inscripciones`: alta individual o en bloque.
     * Devuelve 200 con `{created, failed}` (igual que `POST /usuarios/roles/bloque`).
     */
    public function store(StoreInscripcionesRequest $request): JsonResponse
    {
        $result = $this->inscripciones->inscribirEnBloque(
            $request->target(),
            $request->validated('estudiante_ids'),
            $request->validated('fecha_inscripcion'),
            $request->user(),
        );

        return response()->json([
            'status' => 200,
            'msg' => $result['msg'],
            'data' => [
                'created' => InscripcionResource::collection($result['created'])->resolve(),
                'failed' => $result['failed'],
            ],
        ]);
    }

    /** `POST /academico/secciones/{id}/inscripciones/ordenar-lista`. */
    public function ordenarLista(SeccionTargetRequest $request): JsonResponse
    {
        $inscripciones = $this->inscripciones->ordenarLista($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.inscripcion_lista_ordenada'),
            'data' => InscripcionResource::collection($inscripciones)->resolve(),
        ]);
    }

    /** `PATCH /academico/inscripciones/{id}`. */
    public function update(UpdateInscripcionRequest $request): JsonResponse
    {
        $inscripcion = $this->inscripciones->actualizar($request->target(), $request->validated());
        $inscripcion->load(['estudiante', 'materiasPendientes.materia', 'materiasPendientes.gradoOrigen']);

        return response()->json([
            'status' => 200,
            'msg' => __('academico.inscripcion_actualizada'),
            'data' => InscripcionResource::make($inscripcion)->resolve(),
        ]);
    }

    /** `DELETE /academico/inscripciones/{id}`. */
    public function destroy(InscripcionTargetRequest $request): JsonResponse
    {
        $this->inscripciones->eliminar($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.inscripcion_eliminada'),
        ]);
    }
}
