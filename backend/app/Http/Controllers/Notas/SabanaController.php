<?php

namespace App\Http\Controllers\Notas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Notas\SeccionNotasTargetRequest;
use App\Models\Notas\NotaLapso;
use App\Services\Notas\ExportarSabana;
use App\Services\Notas\PanelNotasService;
use App\Services\Notas\SabanaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Hub de carga de notas, sábana digital consolidada y exportación `.xlsx`
 * (`/api/v1/notas`, docs/fases/fase-3-notas.md §4.4 y §5.2).
 */
class SabanaController extends Controller
{
    public function __construct(
        private readonly PanelNotasService $panel,
        private readonly SabanaService $sabanas,
        private readonly ExportarSabana $exportador,
    ) {}

    /** `GET /notas/panel`: resumen de secciones/materias accesibles para el Hub de Notas. */
    public function panel(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'periodo_escolar_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'lapso_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
        ]);

        return response()->json([
            'status' => 200,
            'data' => $this->panel->resumen(
                $request->user(),
                isset($validated['periodo_escolar_id']) ? (int) $validated['periodo_escolar_id'] : null,
                isset($validated['lapso_id']) ? (int) $validated['lapso_id'] : null,
            ),
        ]);
    }

    /** `GET /notas/secciones/{seccionId}/sabana` */
    public function sabana(SeccionNotasTargetRequest $request): JsonResponse
    {
        Gate::forUser($request->user())->authorize('verSeccion', [NotaLapso::class, $request->seccion()]);

        return response()->json([
            'status' => 200,
            'data' => $this->sabanas->sabana($request->user(), $request->seccion()),
        ]);
    }

    /** `GET /notas/secciones/{seccionId}/sabana/exportar` */
    public function exportar(SeccionNotasTargetRequest $request): StreamedResponse
    {
        $datos = $this->sabanas->sabana($request->user(), $request->seccion());

        return $this->exportador->descargar($datos);
    }
}
