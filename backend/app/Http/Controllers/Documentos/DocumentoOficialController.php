<?php

namespace App\Http\Controllers\Documentos;

use App\Http\Controllers\Controller;
use App\Http\Requests\Documentos\Oficiales\EmitirConstanciaEstudiosRequest;
use App\Http\Requests\Documentos\Oficiales\EmitirNotasCertificadasRequest;
use App\Http\Requests\Documentos\Oficiales\EmitirResumenFinalRequest;
use App\Http\Requests\Documentos\Oficiales\IndexDocumentosOficialesRequest;
use App\Http\Resources\Documentos\DocumentoEmitidoResource;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Documentos\DocumentoEmitido;
use App\Models\Usuarios\Estudiante;
use App\Services\Documentos\DocumentoOficialService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Emisión, historial y descarga de documentos oficiales `.docx` del MPPE
 * (`/api/v1/documentos/oficiales`, docs/fases/fase-4-documentos.md §7.4).
 */
class DocumentoOficialController extends Controller
{
    private const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    public function __construct(private readonly DocumentoOficialService $oficiales) {}

    /** `GET /documentos/oficiales` */
    public function index(IndexDocumentosOficialesRequest $request): JsonResponse
    {
        $paginado = $this->oficiales->listar($request->validated());

        return response()->json([
            'status' => 200,
            'data' => DocumentoEmitidoResource::collection($paginado->items())->resolve(),
            'meta' => [
                'current_page' => $paginado->currentPage(),
                'last_page' => $paginado->lastPage(),
                'per_page' => $paginado->perPage(),
                'total' => $paginado->total(),
            ],
        ]);
    }

    /** `GET /documentos/oficiales/{documentoId}` */
    public function show(int $documentoId): JsonResponse
    {
        $doc = DocumentoEmitido::query()
            ->with(DocumentoEmitidoResource::RELACIONES)
            ->find($documentoId) ?? $this->noEncontrado();

        return response()->json([
            'status' => 200,
            'data' => DocumentoEmitidoResource::make($doc)->resolve(),
        ]);
    }

    /** `POST /documentos/oficiales/resumen-final` (202 en cola `default`) */
    public function emitirResumenFinal(EmitirResumenFinalRequest $request): JsonResponse
    {
        $seccion = Seccion::query()->findOrFail((int) $request->validated('seccion_id'));

        $doc = $this->oficiales->encolarResumenFinal(
            $request->user(),
            $seccion,
            (string) ($request->validated('tipo_evaluacion') ?? 'final'),
            $request->validated('mes_ano'),
        );

        return response()->json([
            'status' => 202,
            'msg' => __('documentos.resumen_final_encolado'),
            'data' => DocumentoEmitidoResource::make($doc)->resolve(),
        ], 202);
    }

    /** `POST /documentos/oficiales/notas-certificadas` (201) */
    public function emitirNotasCertificadas(EmitirNotasCertificadasRequest $request): JsonResponse
    {
        $estudiante = Estudiante::query()->findOrFail((int) $request->validated('estudiante_id'));
        $periodoIds = $request->validated('periodo_ids');

        $doc = $this->oficiales->emitirNotasCertificadas(
            $request->user(),
            $estudiante,
            is_array($periodoIds) ? array_map('intval', $periodoIds) : null,
            $request->validated('lugar_fecha'),
        );

        return response()->json([
            'status' => 201,
            'msg' => __('documentos.notas_certificadas_emitidas'),
            'data' => DocumentoEmitidoResource::make($doc)->resolve(),
        ], 201);
    }

    /** `POST /documentos/oficiales/constancia-estudios` (201) */
    public function emitirConstanciaEstudios(EmitirConstanciaEstudiosRequest $request): JsonResponse
    {
        $estudiante = Estudiante::query()->findOrFail((int) $request->validated('estudiante_id'));
        $periodo = PeriodoEscolar::query()->findOrFail((int) $request->validated('periodo_escolar_id'));

        $doc = $this->oficiales->emitirConstanciaEstudios(
            $request->user(),
            $estudiante,
            $periodo,
            $request->validated('destinatario'),
            $request->validated('motivo'),
            $request->validated('fecha_emision'),
        );

        return response()->json([
            'status' => 201,
            'msg' => __('documentos.constancia_emitida'),
            'data' => DocumentoEmitidoResource::make($doc)->resolve(),
        ], 201);
    }

    /** `GET /documentos/oficiales/{documentoId}/descargar` */
    public function descargar(int $documentoId): BinaryFileResponse|JsonResponse
    {
        $doc = DocumentoEmitido::query()->find($documentoId) ?? $this->noEncontrado();

        if (! $doc->existeArchivo()) {
            return response()->json([
                'status' => 404,
                'msg' => __('documentos.oficial_archivo_no_disponible'),
            ], 404);
        }

        return response()->download(
            Storage::disk('local')->path($doc->archivo),
            $doc->nombre_descarga,
            [
                'Content-Type' => self::MIME_DOCX,
                'Cache-Control' => 'no-store',
            ],
        );
    }

    private function noEncontrado(): never
    {
        abort(response()->json([
            'status' => 404,
            'msg' => __('documentos.oficial_no_encontrado'),
        ], 404));
    }
}
