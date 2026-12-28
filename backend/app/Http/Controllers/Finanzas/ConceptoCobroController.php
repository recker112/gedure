<?php

namespace App\Http\Controllers\Finanzas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finanzas\StoreConceptoCobroRequest;
use App\Http\Requests\Finanzas\UpdateConceptoCobroRequest;
use App\Http\Resources\Finanzas\ConceptoCobroResource;
use App\Models\Finanzas\ConceptoCobro;
use App\Services\Finanzas\ConceptoCobroService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Conceptos de cobro y tarifas (`GET/POST/PUT /api/v1/finanzas/conceptos`,
 * docs/fases/fase-5-finanzas.md §6.1).
 */
class ConceptoCobroController extends Controller
{
    public function index(Request $request, ConceptoCobroService $service): JsonResponse
    {
        $conceptos = $service->listar($request->only(['tipo', 'activo', 'nivel', 'search']));

        return response()->json([
            'status' => 200,
            'data' => ConceptoCobroResource::collection($conceptos)->resolve(),
        ]);
    }

    public function store(StoreConceptoCobroRequest $request, ConceptoCobroService $service): JsonResponse
    {
        $concepto = $service->crear($request->validated());

        return response()->json([
            'status' => 201,
            'msg' => __('finanzas.concepto_creado'),
            'data' => ConceptoCobroResource::make($concepto)->resolve(),
        ], 201);
    }

    public function update(UpdateConceptoCobroRequest $request, int $id, ConceptoCobroService $service): JsonResponse
    {
        $concepto = ConceptoCobro::query()->find($id) ?? abort(response()->json([
            'status' => 404,
            'msg' => __('finanzas.concepto_no_encontrado'),
        ], 404));

        $actualizado = $service->actualizar($concepto, $request->validated());

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.concepto_actualizado'),
            'data' => ConceptoCobroResource::make($actualizado)->resolve(),
        ]);
    }
}
