<?php

namespace App\Http\Controllers\Usuarios;

use App\Enums\Usuarios\Parentesco;
use App\Http\Controllers\Controller;
use App\Http\Requests\Usuarios\Estudiantes\EstudianteTargetRequest;
use App\Http\Requests\Usuarios\Estudiantes\UpdateVinculoRequest;
use App\Http\Requests\Usuarios\Estudiantes\VincularRepresentanteRequest;
use App\Http\Resources\Usuarios\EstudianteResource;
use App\Services\Usuarios\RepresentacionService;
use Illuminate\Http\JsonResponse;

/**
 * Vínculos entre un estudiante y sus representantes
 * (`POST/PATCH/DELETE /estudiantes/{id}/representantes`, docs/fases/fase-1-usuarios.md §4.5).
 */
class RepresentacionController extends Controller
{
    public function __construct(private readonly RepresentacionService $representaciones) {}

    /** `POST /estudiantes/{id}/representantes`. */
    public function store(VincularRepresentanteRequest $request): JsonResponse
    {
        $estudiante = $this->representaciones->vincular(
            estudiante: $request->target(),
            userId: (int) $request->validated('user_id'),
            parentesco: Parentesco::from($request->validated('parentesco')),
            principal: $request->boolean('principal'),
            actor: $request->user(),
        );

        return response()->json([
            'status' => 200,
            'msg' => __('usuarios.vinculo_creado'),
            'data' => EstudianteResource::make($estudiante->load(EstudianteResource::RELACIONES))->resolve(),
        ]);
    }

    /** `PATCH /estudiantes/{id}/representantes/{userId}`. */
    public function update(UpdateVinculoRequest $request, int $id, int $userId): JsonResponse
    {
        $estudiante = $this->representaciones->actualizar(
            estudiante: $request->target(),
            userId: $userId,
            datos: $request->validated(),
        );

        return response()->json([
            'status' => 200,
            'msg' => __('usuarios.vinculo_actualizado'),
            'data' => EstudianteResource::make($estudiante->load(EstudianteResource::RELACIONES))->resolve(),
        ]);
    }

    /** `DELETE /estudiantes/{id}/representantes/{userId}`. */
    public function destroy(EstudianteTargetRequest $request, int $id, int $userId): JsonResponse
    {
        $estudiante = $this->representaciones->desvincular(
            estudiante: $request->target(),
            userId: $userId,
            actor: $request->user(),
        );

        return response()->json([
            'status' => 200,
            'msg' => __('usuarios.vinculo_eliminado'),
            'data' => EstudianteResource::make($estudiante->load(EstudianteResource::RELACIONES))->resolve(),
        ]);
    }
}
