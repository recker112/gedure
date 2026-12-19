<?php

namespace App\Http\Controllers\MisEstudiantes;

use App\Enums\Documentos\EstadoBoleta;
use App\Http\Controllers\Controller;
use App\Http\Resources\MisEstudiantes\MiEstudianteResource;
use App\Models\Documentos\Boleta;
use App\Models\Usuarios\Estudiante;
use App\Services\Documentos\BoletaService;
use App\Services\Finanzas\MorosidadService;
use App\Services\Notas\NotasEstudianteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Vista de solo lectura de los estudiantes vinculados a la persona en sesión
 * (`GET /mis-estudiantes`, notas publicadas y boletas PDF,
 * docs/fases/fase-1-usuarios.md §4.6 y docs/fases/fase-4-documentos.md §7.5).
 *
 * Consulta siempre acotada a `$request->user()->estudiantes()`: un estudiante
 * ajeno o una boleta en borrador responde 404 (no revela su existencia).
 */
class MisEstudiantesController extends Controller
{
    public function __construct(
        private readonly NotasEstudianteService $notasEstudiante,
        private readonly BoletaService $boletas,
        private readonly MorosidadService $morosidad,
    ) {}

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
        $estudiante = $this->buscarPropio($request, $id, self::RELACIONES);

        return response()->json([
            'status' => 200,
            'data' => MiEstudianteResource::make($estudiante)->resolve(),
        ]);
    }

    /** `GET /mis-estudiantes/{id}/notas`: calificaciones sincronizadas con boleta publicada (404 si es ajeno). */
    public function notas(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'periodo_escolar_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
        ]);

        $estudiante = $this->buscarPropio($request, $id);

        return response()->json([
            'status' => 200,
            'data' => $this->notasEstudiante->consultar(
                $estudiante,
                isset($validated['periodo_escolar_id']) ? (int) $validated['periodo_escolar_id'] : null,
            ),
        ]);
    }

    /** `GET /mis-estudiantes/{id}/boletas`: lista boletas publicadas del estudiante (404 si es ajeno). */
    public function boletas(Request $request, int $id): JsonResponse
    {
        $estudiante = $this->buscarPropio($request, $id);
        $bloqueo = $this->morosidad->estadoBloqueo($estudiante);

        $boletas = Boleta::query()
            ->select('boletas.*')
            ->join('inscripciones', 'inscripciones.id', '=', 'boletas.inscripcion_id')
            ->join('periodos_escolares', 'periodos_escolares.id', '=', 'boletas.periodo_escolar_id')
            ->where('inscripciones.estudiante_id', $estudiante->id)
            ->where('boletas.estado', EstadoBoleta::Publicada->value)
            ->with([
                'periodoEscolar:id,nombre,estado',
                'seccion:id,letra,grado_id',
                'seccion.grado:id,nombre,plan_estudio_id',
                'seccion.grado.planEstudio:id,nombre,escala',
            ])
            ->orderByDesc('periodos_escolares.fecha_inicio')
            ->orderByDesc('boletas.id')
            ->get()
            ->map(fn (Boleta $b): array => [
                'id' => $b->id,
                'inscripcion_id' => $b->inscripcion_id,
                'lapso_hasta' => $b->lapso_hasta,
                'observacion' => $b->observacion,
                'bloqueada' => $bloqueo['bloqueada'],
                'descargable' => ! $bloqueo['bloqueada'] && $b->existeArchivo(),
                'generada_at' => $b->generada_at?->toJSON(),
                'publicada_at' => $b->publicada_at?->toJSON(),
                'periodo' => [
                    'id' => $b->periodoEscolar->id,
                    'nombre' => $b->periodoEscolar->nombre,
                    'estado' => $b->periodoEscolar->estado->value,
                ],
                'grado' => $b->seccion->grado->nombre,
                'letra' => $b->seccion->letra,
                'plan' => $b->seccion->grado->planEstudio->nombre,
                'escala' => $b->seccion->grado->planEstudio->escala->value,
            ])
            ->values()
            ->all();

        return response()->json([
            'status' => 200,
            'bloqueo_morosidad' => $bloqueo,
            'data' => $boletas,
        ]);
    }

    /** `GET /mis-estudiantes/{id}/boletas/{boletaId}/descargar`: sirve PDF pre-generado (404 si ajeno o borrador, 403 si retenida por mora). */
    public function descargarBoleta(Request $request, int $id, int $boletaId): BinaryFileResponse|JsonResponse
    {
        $estudiante = $this->buscarPropio($request, $id);

        $boleta = Boleta::query()
            ->whereKey($boletaId)
            ->where('estado', EstadoBoleta::Publicada->value)
            ->whereHas('inscripcion', fn ($q) => $q->where('estudiante_id', $estudiante->id))
            ->first() ?? abort(response()->json([
                'status' => 404,
                'msg' => __('documentos.boleta_no_encontrada'),
            ], 404));

        $bloqueo = $this->morosidad->estadoBloqueo($estudiante);
        if ($bloqueo['bloqueada']) {
            return response()->json([
                'status' => 403,
                'code' => 'BOLETA_BLOQUEADA_MOROSIDAD',
                'msg' => $bloqueo['mensaje'],
                'bloqueo_morosidad' => $bloqueo,
            ], 403);
        }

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

    /**
     * @param  list<string>  $relaciones
     */
    private function buscarPropio(Request $request, int $id, array $relaciones = []): Estudiante
    {
        $query = $request->user()->estudiantes()->whereKey($id);
        if ($relaciones !== []) {
            $query->with($relaciones);
        }

        return $query->first() ?? abort(response()->json([
            'status' => 404,
            'msg' => __('usuarios.estudiante_no_encontrado'),
        ], 404));
    }
}
