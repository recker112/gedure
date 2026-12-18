<?php

namespace App\Http\Controllers\Academico;

use App\Enums\Academico\EstadoInscripcion;
use App\Http\Controllers\Controller;
use App\Http\Requests\Academico\Periodos\CopiarSeccionesRequest;
use App\Http\Requests\Academico\Periodos\IndexPeriodosRequest;
use App\Http\Requests\Academico\Periodos\PeriodoTargetRequest;
use App\Http\Requests\Academico\Periodos\StorePeriodoRequest;
use App\Http\Requests\Academico\Periodos\UpdatePeriodoRequest;
use App\Http\Resources\Academico\PeriodoEscolarResource;
use App\Models\Academico\PeriodoEscolar;
use App\Services\Academico\PeriodoService;
use App\Services\Academico\SeccionService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

/**
 * Periodos escolares (`/api/v1/academico/periodos`,
 * docs/fases/fase-2-academico.md §4.1).
 */
class PeriodoEscolarController extends Controller
{
    public function __construct(
        private readonly PeriodoService $periodos,
        private readonly SeccionService $secciones,
    ) {}

    /** `GET /academico/periodos`: lista todos los periodos con sus 3 lapsos, más reciente primero. */
    public function index(IndexPeriodosRequest $request): JsonResponse
    {
        $estado = $request->validated('estado');

        $periodos = PeriodoEscolar::query()
            ->when($estado !== null && $estado !== '', fn (Builder $q) => $q->where('estado', $estado))
            ->with(PeriodoEscolarResource::RELACIONES)
            ->withCount([
                'secciones',
                'inscripciones',
                'inscripciones as inscripciones_activas_count' => fn (Builder $q) => $q->where('estado', EstadoInscripcion::Activa),
            ])
            ->orderByDesc('fecha_inicio')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'status' => 200,
            'data' => PeriodoEscolarResource::collection($periodos)->resolve(),
        ]);
    }

    /** `GET /academico/periodos/{id}`. */
    public function show(int $id): JsonResponse
    {
        $periodo = PeriodoEscolar::query()
            ->with(PeriodoEscolarResource::RELACIONES)
            ->withCount([
                'secciones',
                'inscripciones',
                'inscripciones as inscripciones_activas_count' => fn (Builder $q) => $q->where('estado', EstadoInscripcion::Activa),
            ])
            ->find($id) ?? abort(response()->json([
                'status' => 404,
                'msg' => __('academico.periodo_no_encontrado'),
            ], 404));

        return response()->json([
            'status' => 200,
            'data' => PeriodoEscolarResource::make($periodo)->resolve(),
        ]);
    }

    /** `POST /academico/periodos` (201). */
    public function store(StorePeriodoRequest $request): JsonResponse
    {
        $periodo = $this->periodos->crear($request->validated());

        return response()->json([
            'status' => 201,
            'msg' => __('academico.periodo_creado'),
            'data' => PeriodoEscolarResource::make($periodo->load(PeriodoEscolarResource::RELACIONES))->resolve(),
        ], 201);
    }

    /** `PATCH /academico/periodos/{id}`. */
    public function update(UpdatePeriodoRequest $request): JsonResponse
    {
        $periodo = $this->periodos->actualizar($request->target(), $request->validated());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.periodo_actualizado'),
            'data' => PeriodoEscolarResource::make($periodo->load(PeriodoEscolarResource::RELACIONES))->resolve(),
        ]);
    }

    /** `DELETE /academico/periodos/{id}`. */
    public function destroy(PeriodoTargetRequest $request): JsonResponse
    {
        $this->periodos->eliminar($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.periodo_eliminado'),
        ]);
    }

    /** `POST /academico/periodos/{id}/activar`. */
    public function activar(PeriodoTargetRequest $request): JsonResponse
    {
        $periodo = $this->periodos->activar($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.periodo_activado'),
            'data' => PeriodoEscolarResource::make($periodo->load(PeriodoEscolarResource::RELACIONES))->resolve(),
        ]);
    }

    /** `POST /academico/periodos/{id}/cerrar`. */
    public function cerrar(PeriodoTargetRequest $request): JsonResponse
    {
        $periodo = $this->periodos->cerrar($request->target(), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.periodo_cerrado'),
            'data' => PeriodoEscolarResource::make($periodo->load(PeriodoEscolarResource::RELACIONES))->resolve(),
        ]);
    }

    /** `POST /academico/periodos/{id}/copiar-secciones`. */
    public function copiarSecciones(CopiarSeccionesRequest $request): JsonResponse
    {
        $origen = PeriodoEscolar::findOrFail($request->integer('periodo_origen_id'));

        $resultado = $this->secciones->copiarDesdePeriodo(
            $request->target(),
            $origen,
            $request->boolean('incluir_docente_guia', true),
            $request->boolean('incluir_asignaciones', true),
        );

        return response()->json([
            'status' => 200,
            'msg' => $resultado['msg'],
            'data' => [
                'created' => $resultado['created'],
                'skipped' => $resultado['skipped'],
                'asignaciones_copiadas' => $resultado['asignaciones_copiadas'],
            ],
        ]);
    }
}
