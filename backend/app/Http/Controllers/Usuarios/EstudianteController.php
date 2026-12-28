<?php

namespace App\Http\Controllers\Usuarios;

use App\Enums\Usuarios\EstadoEstudiante;
use App\Http\Controllers\Controller;
use App\Http\Requests\Usuarios\Estudiantes\EstudianteTargetRequest;
use App\Http\Requests\Usuarios\Estudiantes\IndexEstudiantesRequest;
use App\Http\Requests\Usuarios\Estudiantes\StoreEstudianteRequest;
use App\Http\Requests\Usuarios\Estudiantes\UpdateEstudianteRequest;
use App\Http\Resources\Usuarios\EstudianteResource;
use App\Models\Usuarios\Estudiante;
use App\Services\Usuarios\EstudianteService;
use App\Services\Usuarios\ExportarEstudiantes;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Estudiantes del plantel (docs/fases/fase-1-usuarios.md §4.5): listado, ficha,
 * alta, edición, eliminación y exportación a Excel en streaming.
 */
class EstudianteController extends Controller
{
    public function __construct(private readonly EstudianteService $estudiantes) {}

    /** `GET /estudiantes`: paginado con filtros `q`, `estado` (`activo` por defecto) y `sin_representante`. */
    public function index(IndexEstudiantesRequest $request): JsonResponse
    {
        $pagina = $this->consultaFiltrada($request)
            ->paginate($request->integer('per_page', IndexEstudiantesRequest::POR_PAGINA));

        return response()->json([
            'status' => 200,
            'data' => EstudianteResource::collection($pagina->getCollection())->resolve(),
            'meta' => [
                'current_page' => $pagina->currentPage(),
                'last_page' => $pagina->lastPage(),
                'per_page' => $pagina->perPage(),
                'total' => $pagina->total(),
                'from' => $pagina->firstItem(),
                'to' => $pagina->lastItem(),
            ],
        ]);
    }

    /** `GET /estudiantes/{id}`. */
    public function show(int $id): JsonResponse
    {
        $estudiante = Estudiante::query()
            ->with(EstudianteResource::RELACIONES)
            ->find($id) ?? abort(response()->json([
                'status' => 404,
                'msg' => __('usuarios.estudiante_no_encontrado'),
            ], 404));

        return response()->json([
            'status' => 200,
            'data' => EstudianteResource::make($estudiante)->resolve(),
        ]);
    }

    /** `POST /estudiantes` (201). */
    public function store(StoreEstudianteRequest $request): JsonResponse
    {
        $estudiante = $this->estudiantes->crear($request->validated(), $request->user());

        return response()->json([
            'status' => 201,
            'msg' => __('usuarios.estudiante_creado'),
            'data' => EstudianteResource::make($estudiante->load(EstudianteResource::RELACIONES))->resolve(),
        ], 201);
    }

    /** `PATCH /estudiantes/{id}`: solo los campos enviados. */
    public function update(UpdateEstudianteRequest $request): JsonResponse
    {
        $estudiante = $this->estudiantes->actualizar($request->target(), $request->validated());

        return response()->json([
            'status' => 200,
            'msg' => __('usuarios.estudiante_actualizado'),
            'data' => EstudianteResource::make($estudiante->load(EstudianteResource::RELACIONES))->resolve(),
        ]);
    }

    /** `DELETE /estudiantes/{id}`: borra un alta errónea. */
    public function destroy(EstudianteTargetRequest $request): JsonResponse
    {
        $this->estudiantes->eliminar($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('usuarios.estudiante_eliminado'),
        ]);
    }

    /** `GET /estudiantes/exportar`: `.xlsx` en streaming con los mismos filtros del listado. */
    public function exportar(IndexEstudiantesRequest $request, ExportarEstudiantes $exportador): StreamedResponse
    {
        return $exportador->descargar($this->consultaFiltrada($request));
    }

    /** @return Builder<Estudiante> */
    private function consultaFiltrada(IndexEstudiantesRequest $request): Builder
    {
        $q = trim((string) $request->validated('q'));
        $estado = $request->validated('estado') ?? EstadoEstudiante::Activo->value;
        $sinRepresentante = $request->boolean('sin_representante');

        return Estudiante::query()
            ->when($estado !== 'todos', fn (Builder $query) => $query->where('estado', $estado))
            ->when($q !== '', fn (Builder $query) => $query->buscar($q))
            ->when($sinRepresentante, fn (Builder $query) => $query->doesntHave('representantes'))
            ->orderBy('apellidos')
            ->orderBy('nombres')
            ->orderBy('id')
            ->with(EstudianteResource::RELACIONES);
    }
}
