<?php

namespace App\Http\Controllers\MisEstudiantes;

use App\Http\Controllers\Controller;
use App\Http\Resources\MisEstudiantes\MiEstudianteResource;
use App\Services\Notas\NotasEstudianteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Vista de solo lectura de los estudiantes vinculados a la persona en sesión
 * (`GET /mis-estudiantes` y `GET /mis-estudiantes/{id}`,
 * docs/fases/fase-1-usuarios.md §4.6).
 *
 * Consulta siempre acotada a `$request->user()->estudiantes()`: un estudiante
 * ajeno responde 404 (no revela su existencia).
 */
class MisEstudiantesController extends Controller
{
    public function __construct(private readonly NotasEstudianteService $notasEstudiante) {}

    private const RELACIONES = [
        'representantes',
        'inscripcionActual.seccion.grado.planEstudio',
        'inscripcionActual.periodoEscolar',
    ];

    /** `GET /mis-estudiantes`: lista sin paginar de los estudiantes propios. */
    public function index(Request $request): JsonResponse
    {
        $estudiantes = $request->user()
            ->estudiantes()
            ->with(self::RELACIONES)
            ->get();

        return response()->json([
            'status' => 200,
            'data' => MiEstudianteResource::collection($estudiantes)->resolve(),
        ]);
    }

    /** `GET /mis-estudiantes/{id}`: ficha reducida si es suyo; 404 si no. */
    public function show(Request $request, int $id): JsonResponse
    {
        $estudiante = $request->user()
            ->estudiantes()
            ->with(self::RELACIONES)
            ->whereKey($id)
            ->first() ?? abort(response()->json([
                'status' => 404,
                'msg' => __('usuarios.estudiante_no_encontrado'),
            ], 404));

        return response()->json([
            'status' => 200,
            'data' => MiEstudianteResource::make($estudiante)->resolve(),
        ]);
    }

    /** `GET /mis-estudiantes/{id}/notas`: calificaciones del estudiante vinculado (404 si es ajeno). */
    public function notas(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'periodo_escolar_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
        ]);

        $estudiante = $request->user()
            ->estudiantes()
            ->whereKey($id)
            ->first() ?? abort(response()->json([
                'status' => 404,
                'msg' => __('usuarios.estudiante_no_encontrado'),
            ], 404));

        return response()->json([
            'status' => 200,
            'data' => $this->notasEstudiante->consultar(
                $estudiante,
                isset($validated['periodo_escolar_id']) ? (int) $validated['periodo_escolar_id'] : null,
            ),
        ]);
    }
}
