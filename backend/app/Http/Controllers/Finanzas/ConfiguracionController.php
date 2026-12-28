<?php

namespace App\Http\Controllers\Finanzas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finanzas\UpdateConfiguracionFinanzasRequest;
use App\Http\Resources\Finanzas\ConfiguracionFinanzasResource;
use App\Services\Finanzas\ConfiguracionFinanzasService;
use Illuminate\Http\JsonResponse;

/**
 * Configuración global financiera (`GET/PUT /api/v1/finanzas/configuracion`,
 * docs/fases/fase-5-finanzas.md §6.1).
 */
class ConfiguracionController extends Controller
{
    public function show(ConfiguracionFinanzasService $service): JsonResponse
    {
        return response()->json([
            'status' => 200,
            'data' => ConfiguracionFinanzasResource::make($service->obtener())->resolve(),
        ]);
    }

    public function update(UpdateConfiguracionFinanzasRequest $request, ConfiguracionFinanzasService $service): JsonResponse
    {
        $config = $service->actualizar($request->validated(), $request->user());

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.configuracion_actualizada'),
            'data' => ConfiguracionFinanzasResource::make($config)->resolve(),
        ]);
    }
}
