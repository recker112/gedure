<?php

namespace App\Http\Controllers\Academico;

use App\Enums\Academico\EstadoInscripcion;
use App\Http\Controllers\Controller;
use App\Http\Requests\Academico\Secciones\IndexSeccionesRequest;
use App\Http\Requests\Academico\Secciones\SeccionTargetRequest;
use App\Http\Requests\Academico\Secciones\StoreSeccionRequest;
use App\Http\Requests\Academico\Secciones\SyncAsignacionesRequest;
use App\Http\Requests\Academico\Secciones\UpdateSeccionRequest;
use App\Http\Resources\Academico\AsignacionResource;
use App\Http\Resources\Academico\SeccionResource;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Services\Academico\AsignacionService;
use App\Services\Academico\SeccionService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * Secciones y asignaciones de profesores (`/api/v1/academico/secciones`,
 * docs/fases/fase-2-academico.md §4.3).
 */
class SeccionController extends Controller
{
    public function __construct(
        private readonly SeccionService $secciones,
        private readonly AsignacionService $asignaciones,
    ) {}

    /**
     * `GET /academico/secciones`: por defecto del periodo activo (o el más reciente).
     * Acotado por `visiblesPara` si el usuario es profesor sin permisos de gestión.
     */
    public function index(IndexSeccionesRequest $request): JsonResponse
    {
        $periodoId = $request->validated('periodo_escolar_id')
            ?? PeriodoEscolar::query()->activo()->value('id')
            ?? PeriodoEscolar::query()->orderByDesc('fecha_inicio')->orderByDesc('id')->value('id');

        if ($periodoId === null) {
            return response()->json(['status' => 200, 'data' => []]);
        }

        $planId = $request->validated('plan_estudio_id');
        $gradoId = $request->validated('grado_id');
        $q = trim((string) $request->validated('q'));

        $secciones = Seccion::query()
            ->select('secciones.*')
            ->join('grados', 'grados.id', '=', 'secciones.grado_id')
            ->where('secciones.periodo_escolar_id', $periodoId)
            ->visiblesPara($request->user())
            ->when($planId !== null, fn (Builder $query) => $query->where('grados.plan_estudio_id', $planId))
            ->when($gradoId !== null, fn (Builder $query) => $query->where('secciones.grado_id', $gradoId))
            ->when($q !== '', fn (Builder $query) => $query->buscar($q))
            ->with([
                'periodoEscolar',
                'grado' => fn ($g) => $g->with('planEstudio')->withCount('pensum'),
                'docenteGuia',
            ])
            ->withCount([
                'asignaciones',
                'inscripciones' => fn (Builder $q) => $q->where('estado', EstadoInscripcion::Activa),
            ])
            ->orderBy('grados.plan_estudio_id')
            ->orderBy('grados.orden')
            ->orderBy('secciones.letra')
            ->get();

        return response()->json([
            'status' => 200,
            'data' => SeccionResource::collection($secciones)->resolve(),
        ]);
    }

    /** `GET /academico/secciones/{id}`: exige `SeccionPolicy::view`. */
    public function show(Request $request, int $id): JsonResponse
    {
        $seccion = Seccion::query()
            ->with([
                'periodoEscolar',
                'grado.planEstudio',
                'grado.pensum.materia',
                'docenteGuia',
                'asignaciones.materia',
                'asignaciones.profesor',
                'inscripciones' => fn ($q) => $q
                    ->select('inscripciones.*')
                    ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
                    ->where('inscripciones.estado', EstadoInscripcion::Activa)
                    ->with(['estudiante', 'materiasPendientes.materia', 'materiasPendientes.gradoOrigen'])
                    ->orderByRaw('inscripciones.numero_lista IS NULL')
                    ->orderBy('inscripciones.numero_lista')
                    ->orderBy('estudiantes.apellidos')
                    ->orderBy('estudiantes.nombres'),
            ])
            ->withCount([
                'inscripciones' => fn (Builder $q) => $q->where('estado', EstadoInscripcion::Activa),
            ])
            ->find($id) ?? abort(response()->json([
                'status' => 404,
                'msg' => __('academico.seccion_no_encontrada'),
            ], 404));

        Gate::forUser($request->user())->authorize('view', $seccion);

        return response()->json([
            'status' => 200,
            'data' => SeccionResource::make($seccion)->resolve(),
        ]);
    }

    /** `POST /academico/secciones` (201). */
    public function store(StoreSeccionRequest $request): JsonResponse
    {
        $seccion = $this->secciones->crear($request->validated());
        $seccion->load([
            'periodoEscolar',
            'grado' => fn ($g) => $g->with('planEstudio')->withCount('pensum'),
            'docenteGuia',
        ])->loadCount('asignaciones');

        return response()->json([
            'status' => 201,
            'msg' => __('academico.seccion_creada'),
            'data' => SeccionResource::make($seccion)->resolve(),
        ], 201);
    }

    /** `PATCH /academico/secciones/{id}`. */
    public function update(UpdateSeccionRequest $request): JsonResponse
    {
        $seccion = $this->secciones->actualizar($request->target(), $request->validated());
        $seccion->load([
            'periodoEscolar',
            'grado' => fn ($g) => $g->with('planEstudio')->withCount('pensum'),
            'docenteGuia',
        ])->loadCount('asignaciones');

        return response()->json([
            'status' => 200,
            'msg' => __('academico.seccion_actualizada'),
            'data' => SeccionResource::make($seccion)->resolve(),
        ]);
    }

    /** `DELETE /academico/secciones/{id}`. */
    public function destroy(SeccionTargetRequest $request): JsonResponse
    {
        $this->secciones->eliminar($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.seccion_eliminada'),
        ]);
    }

    /** `PUT /academico/secciones/{id}/asignaciones`. */
    public function syncAsignaciones(SyncAsignacionesRequest $request): JsonResponse
    {
        $asignaciones = $this->asignaciones->sincronizar($request->target(), $request->validated('asignaciones'));

        return response()->json([
            'status' => 200,
            'msg' => __('academico.asignaciones_actualizadas'),
            'data' => AsignacionResource::collection($asignaciones)->resolve(),
        ]);
    }
}
