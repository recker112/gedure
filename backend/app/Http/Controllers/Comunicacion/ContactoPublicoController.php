<?php

namespace App\Http\Controllers\Comunicacion;

use App\Http\Controllers\Controller;
use App\Http\Requests\Comunicacion\StoreContactoPublicoRequest;
use App\Services\Comunicacion\SoporteService;
use Illuminate\Http\JsonResponse;

class ContactoPublicoController extends Controller
{
    public function __construct(private readonly SoporteService $soporte) {}

    public function store(StoreContactoPublicoRequest $request): JsonResponse
    {
        $reporte = $this->soporte->crearDesdeContactoWeb($request->validated());

        if ($reporte === null) {
            return response()->json([
                'status' => 200,
                'msg' => __('comunicacion.contacto_recibido'),
                'data' => null,
            ]);
        }

        return response()->json([
            'status' => 201,
            'msg' => __('comunicacion.contacto_recibido'),
            'data' => [
                'codigo' => $reporte->codigo,
            ],
        ], 201);
    }
}
