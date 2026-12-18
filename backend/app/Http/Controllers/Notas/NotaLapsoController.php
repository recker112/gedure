<?php

namespace App\Http\Controllers\Notas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Notas\Carga\CorregirEnPlanillaRequest;
use App\Http\Requests\Notas\Carga\CorregirNotaLapsoRequest;
use App\Http\Requests\Notas\Carga\GuardarNotasLapsoRequest;
use App\Http\Requests\Notas\Carga\IndexHistorialNotasRequest;
use App\Http\Requests\Notas\PlanillaTargetRequest;
use App\Http\Resources\Notas\NotaHistorialResource;
use App\Http\Resources\Notas\NotaLapsoResource;
use App\Models\Notas\NotaHistorial;
use App\Models\Notas\NotaLapso;
use App\Policies\Notas\NotaPolicy;
use App\Services\Notas\NotaLapsoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

/**
 * Carga, consulta, corrección post-cierre e historial de notas de lapso
 * (`/api/v1/notas`, docs/fases/fase-3-notas.md §4.1).
 */
class NotaLapsoController extends Controller
{
    public const HISTORIAL_POR_PAGINA = 25;

    public function __construct(private readonly NotaLapsoService $notas) {}

    /** `GET /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}` */
    public function planilla(PlanillaTargetRequest $request): JsonResponse
    {
        Gate::forUser($request->user())->authorize('verPlanilla', [
            NotaLapso::class,
            $request->seccion(),
            $request->materia(),
        ]);

        return response()->json([
            'status' => 200,
            'data' => $this->notas->planilla(
                $request->user(),
                $request->seccion(),
                $request->materia(),
                $request->lapso(),
            ),
        ]);
    }

    /** `PUT /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}` */
    public function guardar(GuardarNotasLapsoRequest $request): JsonResponse
    {
        Gate::forUser($request->user())->authorize('cargarPlanilla', [
            NotaLapso::class,
            $request->seccion(),
            $request->materia(),
        ]);

        $resumen = $this->notas->guardarLote(
            $request->user(),
            $request->seccion(),
            $request->materia(),
            $request->lapso(),
            $request->validated('notas'),
        );

        return response()->json([
            'status' => 200,
            'msg' => $resumen['saved'] > 0 ? __('notas.notas_guardadas') : __('notas.notas_sin_cambios'),
            'data' => $resumen,
        ]);
    }

    /** `PATCH /notas/lapso/{id}/corregir` */
    public function corregir(CorregirNotaLapsoRequest $request): JsonResponse
    {
        $nota = $this->notas->corregir($request->user(), $request->target(), $request->validated());

        return response()->json([
            'status' => 200,
            'msg' => __('notas.nota_corregida'),
            'data' => NotaLapsoResource::make($nota)->resolve(),
        ]);
    }

    /** `POST /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/corregir` */
    public function corregirEnPlanilla(CorregirEnPlanillaRequest $request): JsonResponse
    {
        $nota = $this->notas->corregirEnPlanilla(
            $request->user(),
            $request->seccion(),
            $request->materia(),
            $request->lapso(),
            $request->validated(),
        );

        return response()->json([
            'status' => 200,
            'msg' => __('notas.nota_corregida'),
            'data' => NotaLapsoResource::make($nota)->resolve(),
        ]);
    }

    /** `GET /notas/secciones/{seccionId}/historial` */
    public function historial(IndexHistorialNotasRequest $request): JsonResponse
    {
        $seccion = $request->seccion();
        $user = $request->user();

        Gate::forUser($user)->authorize('verSeccion', [NotaLapso::class, $seccion]);

        $query = NotaHistorial::query()
            ->whereHas('inscripcion', fn ($q) => $q->where('seccion_id', $seccion->id))
            ->when($request->validated('materia_id'), fn ($q, $materiaId) => $q->where('materia_id', (int) $materiaId))
            ->when($request->validated('lapso_id'), fn ($q, $lapsoId) => $q->where('lapso_id', (int) $lapsoId))
            ->when($request->validated('inscripcion_id'), fn ($q, $inscId) => $q->where('inscripcion_id', (int) $inscId))
            ->with(['actor:id,name', 'inscripcion.estudiante', 'materia', 'lapso']);

        // Un profesor que NO es docente guía ni tiene visión global solo ve el historial de sus materias asignadas
        if (! NotaPolicy::veTodas($user) && $seccion->docente_guia_id !== $user->id) {
            $misMaterias = $seccion->asignaciones()->where('profesor_id', $user->id)->pluck('materia_id');
            $query->whereIn('materia_id', $misMaterias);
        }

        $perPage = (int) ($request->validated('per_page') ?? self::HISTORIAL_POR_PAGINA);
        $pagina = $query->orderByDesc('created_at')->orderByDesc('id')->cursorPaginate($perPage);

        return response()->json([
            'status' => 200,
            'data' => NotaHistorialResource::collection($pagina->getCollection())->resolve(),
            'next_cursor' => $pagina->nextCursor()?->encode(),
        ]);
    }
}
