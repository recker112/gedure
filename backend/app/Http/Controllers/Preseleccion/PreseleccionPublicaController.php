<?php

namespace App\Http\Controllers\Preseleccion;

use App\Http\Controllers\Controller;
use App\Http\Requests\Preseleccion\ConsultarSolicitudPublicaRequest;
use App\Http\Requests\Preseleccion\StoreSolicitudPublicaRequest;
use App\Http\Resources\Preseleccion\ConsultaSolicitudPublicaResource;
use App\Http\Resources\Preseleccion\ConvocatoriaPublicaResource;
use App\Services\Preseleccion\PreseleccionPublicaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PreseleccionPublicaController extends Controller
{
    public function __construct(private readonly PreseleccionPublicaService $preseleccion) {}

    public function activa(Request $request): JsonResponse
    {
        $convocatoria = $this->preseleccion->obtenerActiva();

        return response()->json([
            'status' => 200,
            'data' => $convocatoria !== null
                ? (new ConvocatoriaPublicaResource($convocatoria))->resolve($request)
                : null,
        ]);
    }

    public function store(StoreSolicitudPublicaRequest $request): JsonResponse
    {
        $solicitud = $this->preseleccion->registrarSolicitud($request->validated());

        if ($solicitud === null) {
            return response()->json([
                'status' => 200,
                'msg' => __('preseleccion.solicitud_recibida'),
                'data' => null,
            ]);
        }

        return response()->json([
            'status' => 201,
            'msg' => __('preseleccion.solicitud_recibida'),
            'data' => [
                'codigo' => $solicitud->codigo,
            ],
        ], 201);
    }

    public function consultar(ConsultarSolicitudPublicaRequest $request): JsonResponse
    {
        $datos = $request->validated();
        $solicitud = $this->preseleccion->consultarEstado(
            (string) $datos['codigo'],
            (string) $datos['representante_cedula'],
        );

        if ($solicitud === null) {
            return response()->json([
                'status' => 404,
                'msg' => __('preseleccion.consulta_no_encontrada'),
            ], 404);
        }

        return response()->json([
            'status' => 200,
            'data' => (new ConsultaSolicitudPublicaResource($solicitud))->resolve($request),
        ]);
    }
}
