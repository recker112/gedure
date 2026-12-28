<?php

namespace App\Http\Controllers\Academico;

use App\Http\Controllers\Controller;
use App\Http\Requests\Academico\Planes\IndexMateriasRequest;
use App\Http\Requests\Academico\Planes\MateriaTargetRequest;
use App\Http\Requests\Academico\Planes\StoreMateriaRequest;
use App\Http\Requests\Academico\Planes\UpdateMateriaRequest;
use App\Http\Resources\Academico\MateriaResource;
use App\Models\Academico\Materia;
use App\Services\Academico\MateriaService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

/**
 * Catálogo único de materias (`/api/v1/academico/materias`,
 * docs/fases/fase-2-academico.md §4.2).
 */
class MateriaController extends Controller
{
    public function __construct(private readonly MateriaService $materias) {}

    /** `GET /academico/materias`: ordenado por nombre, con filtros `q` y `activa`. */
    public function index(IndexMateriasRequest $request): JsonResponse
    {
        $q = trim((string) $request->validated('q'));
        $activa = $request->validated('activa');

        $materias = Materia::query()
            ->when($q !== '', fn (Builder $query) => $query->buscar($q))
            ->when($activa !== null, fn (Builder $query) => $query->where('activa', (bool) $activa))
            ->withCount('pensumMaterias')
            ->orderBy('nombre')
            ->orderBy('id')
            ->get();

        return response()->json([
            'status' => 200,
            'data' => MateriaResource::collection($materias)->resolve(),
        ]);
    }

    /** `POST /academico/materias` (201). */
    public function store(StoreMateriaRequest $request): JsonResponse
    {
        $materia = $this->materias->crear($request->validated());
        $materia->loadCount('pensumMaterias');

        return response()->json([
            'status' => 201,
            'msg' => __('academico.materia_creada'),
            'data' => MateriaResource::make($materia)->resolve(),
        ], 201);
    }

    /** `PATCH /academico/materias/{id}`. */
    public function update(UpdateMateriaRequest $request): JsonResponse
    {
        $materia = $this->materias->actualizar($request->target(), $request->validated());
        $materia->loadCount('pensumMaterias');

        return response()->json([
            'status' => 200,
            'msg' => __('academico.materia_actualizada'),
            'data' => MateriaResource::make($materia)->resolve(),
        ]);
    }

    /** `DELETE /academico/materias/{id}`. */
    public function destroy(MateriaTargetRequest $request): JsonResponse
    {
        $this->materias->eliminar($request->target());

        return response()->json([
            'status' => 200,
            'msg' => __('academico.materia_eliminada'),
        ]);
    }
}
