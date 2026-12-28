<?php

namespace App\Http\Controllers\Documentos;

use App\Http\Controllers\Controller;
use App\Http\Requests\Documentos\Boletas\GenerarBoletaIndividualRequest;
use App\Http\Requests\Documentos\Boletas\GenerarBoletaLoteRequest;
use App\Http\Resources\Documentos\BoletaLoteResource;
use App\Http\Resources\Documentos\BoletaResource;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Documentos\Boleta;
use App\Models\Documentos\BoletaLote;
use App\Services\Documentos\BoletaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Gestión de boletas escolares acumulativas en PDF (`/api/v1/documentos/boletas`,
 * docs/fases/fase-4-documentos.md §7.2).
 */
class BoletaController extends Controller
{
    public function __construct(private readonly BoletaService $boletas) {}

    /** `GET /documentos/boletas/secciones/{seccionId}` */
    public function seccion(Request $request, int $seccionId): JsonResponse
    {
        $seccion = $this->buscarSeccion($seccionId);
        Gate::forUser($request->user())->authorize('verSeccion', [Boleta::class, $seccion]);

        return response()->json([
            'status' => 200,
            'data' => $this->boletas->resumenSeccion($seccion),
        ]);
    }

    /** `POST /documentos/boletas/secciones/{seccionId}/lotes` (202) */
    public function encolarSeccion(GenerarBoletaLoteRequest $request, int $seccionId): JsonResponse
    {
        $seccion = $this->buscarSeccion($seccionId);
        $lote = $this->boletas->encolarLoteSeccion(
            $request->user(),
            $seccion,
            (int) $request->validated('lapso_hasta'),
            $request->validated('observacion'),
            (bool) $request->boolean('publicar_al_terminar'),
        );

        return response()->json([
            'status' => 202,
            'msg' => __('documentos.lote_encolado'),
            'data' => BoletaLoteResource::make($lote)->resolve(),
        ], 202);
    }

    /** `POST /documentos/boletas/periodos/{periodoId}/lotes` (202) */
    public function encolarPeriodo(GenerarBoletaLoteRequest $request, int $periodoId): JsonResponse
    {
        $periodo = $this->buscarPeriodo($periodoId);
        $resultado = $this->boletas->encolarLotesPeriodo(
            $request->user(),
            $periodo,
            (int) $request->validated('lapso_hasta'),
            $request->validated('observacion'),
            (bool) $request->boolean('publicar_al_terminar'),
        );

        return response()->json([
            'status' => 202,
            'msg' => __('documentos.lotes_periodo_encolados', ['creados' => $resultado['creados']]),
            'data' => [
                'creados' => $resultado['creados'],
                'omitidos' => $resultado['omitidos'],
                'lotes' => BoletaLoteResource::collection($resultado['lotes'])->resolve(),
            ],
        ], 202);
    }

    /** `GET /documentos/boletas/lotes/{loteId}` */
    public function verLote(Request $request, int $loteId): JsonResponse
    {
        $lote = BoletaLote::query()->with(BoletaLoteResource::RELACIONES)->find($loteId)
            ?? $this->noEncontrado(__('documentos.lote_no_encontrado'));

        Gate::forUser($request->user())->authorize('verLote', [Boleta::class, $lote]);

        return response()->json([
            'status' => 200,
            'data' => BoletaLoteResource::make($lote)->resolve(),
        ]);
    }

    /** `POST /documentos/boletas/inscripciones/{inscripcionId}` */
    public function generarIndividual(GenerarBoletaIndividualRequest $request, int $inscripcionId): JsonResponse
    {
        $inscripcion = Inscripcion::query()->find($inscripcionId)
            ?? $this->noEncontrado(__('academico.inscripcion_no_encontrada'));

        $boleta = $this->boletas->generarIndividual(
            $request->user(),
            $inscripcion,
            (int) $request->validated('lapso_hasta'),
            $request->validated('observacion'),
        );

        return response()->json([
            'status' => 200,
            'msg' => __('documentos.boleta_generada'),
            'data' => BoletaResource::make($boleta)->resolve(),
        ]);
    }

    /** `POST /documentos/boletas/secciones/{seccionId}/publicar` */
    public function publicarSeccion(Request $request, int $seccionId): JsonResponse
    {
        $seccion = $this->buscarSeccion($seccionId);
        $actualizadas = $this->boletas->publicarSeccion($request->user(), $seccion);

        return response()->json([
            'status' => 200,
            'msg' => __('documentos.boletas_publicadas', ['cantidad' => $actualizadas]),
            'data' => ['actualizadas' => $actualizadas],
        ]);
    }

    /** `POST /documentos/boletas/secciones/{seccionId}/despublicar` */
    public function despublicarSeccion(int $seccionId): JsonResponse
    {
        $seccion = $this->buscarSeccion($seccionId);
        $actualizadas = $this->boletas->despublicarSeccion($seccion);

        return response()->json([
            'status' => 200,
            'msg' => __('documentos.boletas_despublicadas', ['cantidad' => $actualizadas]),
            'data' => ['actualizadas' => $actualizadas],
        ]);
    }

    /** `POST /documentos/boletas/periodos/{periodoId}/publicar` */
    public function publicarPeriodo(Request $request, int $periodoId): JsonResponse
    {
        $periodo = $this->buscarPeriodo($periodoId);
        $actualizadas = $this->boletas->publicarPeriodo($request->user(), $periodo);

        return response()->json([
            'status' => 200,
            'msg' => __('documentos.boletas_publicadas', ['cantidad' => $actualizadas]),
            'data' => ['actualizadas' => $actualizadas],
        ]);
    }

    /** `POST /documentos/boletas/periodos/{periodoId}/despublicar` */
    public function despublicarPeriodo(int $periodoId): JsonResponse
    {
        $periodo = $this->buscarPeriodo($periodoId);
        $actualizadas = $this->boletas->despublicarPeriodo($periodo);

        return response()->json([
            'status' => 200,
            'msg' => __('documentos.boletas_despublicadas', ['cantidad' => $actualizadas]),
            'data' => ['actualizadas' => $actualizadas],
        ]);
    }

    /** `POST /documentos/boletas/{boletaId}/publicar` */
    public function publicarBoleta(Request $request, int $boletaId): JsonResponse
    {
        $boleta = $this->buscarBoleta($boletaId);
        $boleta = $this->boletas->publicarBoleta($request->user(), $boleta);

        return response()->json([
            'status' => 200,
            'msg' => __('documentos.boleta_publicada'),
            'data' => BoletaResource::make($boleta)->resolve(),
        ]);
    }

    /** `POST /documentos/boletas/{boletaId}/despublicar` */
    public function despublicarBoleta(int $boletaId): JsonResponse
    {
        $boleta = $this->buscarBoleta($boletaId);
        $boleta = $this->boletas->despublicarBoleta($boleta);

        return response()->json([
            'status' => 200,
            'msg' => __('documentos.boleta_despublicada'),
            'data' => BoletaResource::make($boleta)->resolve(),
        ]);
    }

    /** `GET /documentos/boletas/{boletaId}/descargar` */
    public function descargar(Request $request, int $boletaId): BinaryFileResponse|JsonResponse
    {
        $boleta = $this->buscarBoleta($boletaId);
        Gate::forUser($request->user())->authorize('verBoleta', [Boleta::class, $boleta]);

        if (! $boleta->existeArchivo()) {
            return response()->json([
                'status' => 404,
                'msg' => __('documentos.boleta_archivo_no_encontrado'),
            ], 404);
        }

        $nombre = $this->boletas->nombreDescarga($boleta);
        $ruta = Storage::disk('local')->path($boleta->archivo);

        if ($request->boolean('inline')) {
            return response()->file($ruta, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'inline; filename="'.$nombre.'"',
                'Cache-Control' => 'no-store',
            ]);
        }

        return response()->download($ruta, $nombre, [
            'Content-Type' => 'application/pdf',
            'Cache-Control' => 'no-store',
        ]);
    }

    /** `GET /documentos/boletas/secciones/{seccionId}/zip` */
    public function descargarZip(Request $request, int $seccionId): BinaryFileResponse
    {
        $seccion = $this->buscarSeccion($seccionId);
        Gate::forUser($request->user())->authorize('verSeccion', [Boleta::class, $seccion]);

        $zip = $this->boletas->construirZipSeccion($seccion);

        return response()->download($zip['ruta'], $zip['nombre'], [
            'Content-Type' => 'application/zip',
            'Cache-Control' => 'no-store',
        ])->deleteFileAfterSend(true);
    }

    private function buscarSeccion(int $seccionId): Seccion
    {
        return Seccion::query()->find($seccionId)
            ?? $this->noEncontrado(__('academico.seccion_no_encontrada'));
    }

    private function buscarPeriodo(int $periodoId): PeriodoEscolar
    {
        return PeriodoEscolar::query()->find($periodoId)
            ?? $this->noEncontrado(__('academico.periodo_no_encontrado'));
    }

    private function buscarBoleta(int $boletaId): Boleta
    {
        return Boleta::query()->find($boletaId)
            ?? $this->noEncontrado(__('documentos.boleta_no_encontrada'));
    }

    private function noEncontrado(string $msg): never
    {
        abort(response()->json(['status' => 404, 'msg' => $msg], 404));
    }
}
