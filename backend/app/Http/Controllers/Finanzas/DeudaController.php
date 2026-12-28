<?php

namespace App\Http\Controllers\Finanzas;

use App\Http\Controllers\Controller;
use App\Http\Requests\Finanzas\BuscarRepresentantesDeudaRequest;
use App\Http\Requests\Finanzas\MotivoDeudaRequest;
use App\Http\Requests\Finanzas\StoreDeudaAbonoRequest;
use App\Http\Requests\Finanzas\StoreDeudaRequest;
use App\Http\Resources\Finanzas\DeudaAbonoResource;
use App\Http\Resources\Finanzas\DeudaResource;
use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\Finanzas\Deuda;
use App\Models\Finanzas\Monedero;
use App\Models\Finanzas\TasaCambio;
use App\Models\User;
use App\Services\Finanzas\DeudaAgrupadaService;
use App\Services\Finanzas\DeudaService;
use App\Support\Dinero;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Deudas, abonos, exoneraciones y anulaciones (`/api/v1/finanzas/deudas`,
 * docs/fases/fase-5-finanzas.md §6.1).
 */
class DeudaController extends Controller
{
    public function representantes(BuscarRepresentantesDeudaRequest $request, DeudaService $service): JsonResponse
    {
        $representantes = $service->buscarRepresentantes($request->validated('q'))
            ->map(fn (User $representante) => [
                'id' => $representante->id,
                'name' => $representante->name,
                'username' => $representante->username,
            ]);

        return response()->json(['status' => 200, 'data' => $representantes]);
    }

    public function resumen(Request $request, DeudaService $service): JsonResponse
    {
        $periodoId = $request->query('periodo_escolar_id') ? (int) $request->query('periodo_escolar_id') : null;

        return response()->json(['status' => 200, 'data' => $service->resumen($periodoId)]);
    }

    public function index(Request $request, DeudaService $service): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 25)));
        $paginado = $service->listar($request->only([
            'search', 'estado', 'vencidas', 'tipo', 'periodo_escolar_id',
            'estudiante_id', 'representante_id', 'mes_correspondiente', 'lote_id',
        ]), $perPage);

        $diasGracia = ConfiguracionFinanzas::actual()->dias_gracia_mora;
        $tasa = TasaCambio::vigente('USD')?->tasa_x10000;
        $items = array_map(fn (Deuda $d) => DeudaResource::make($d)->conContexto($diasGracia, $tasa)->resolve(), $paginado->items());

        return response()->json([
            'status' => 200,
            'data' => $items,
            'meta' => [
                'current_page' => $paginado->currentPage(),
                'last_page' => $paginado->lastPage(),
                'per_page' => $paginado->perPage(),
                'total' => $paginado->total(),
            ],
        ]);
    }

    public function porEstudiante(Request $request, DeudaAgrupadaService $service): JsonResponse
    {
        $perPage = min(100, max(1, (int) $request->query('per_page', 25)));
        $resultado = $service->porEstudiante($request->only([
            'search', 'estado', 'vencidas', 'tipo', 'periodo_escolar_id',
            'estudiante_id', 'representante_id', 'mes_correspondiente', 'lote_id',
        ]), $perPage);
        $paginado = $resultado['paginado'];

        return response()->json([
            'status' => 200,
            'data' => $resultado['items'],
            'meta' => [
                'current_page' => $paginado->currentPage(),
                'last_page' => $paginado->lastPage(),
                'per_page' => $paginado->perPage(),
                'total' => $paginado->total(),
            ],
        ]);
    }

    public function store(StoreDeudaRequest $request, DeudaService $service): JsonResponse
    {
        $deuda = $service->crearIndividual($request->validated(), $request->user());
        $diasGracia = ConfiguracionFinanzas::actual()->dias_gracia_mora;
        $tasa = TasaCambio::vigente('USD')?->tasa_x10000;

        return response()->json([
            'status' => 201,
            'msg' => __('finanzas.deuda_creada'),
            'data' => DeudaResource::make($deuda)->conContexto($diasGracia, $tasa)->resolve(),
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $deuda = $this->buscarDeuda($id)->load([
            'estudiante:id,cedula,nacionalidad,nombres,apellidos,becado',
            'representante:id,name,username,email',
            'periodoEscolar:id,nombre',
            'concepto:id,nombre,tipo',
            'abonos.registradoPor:id,name,username',
        ]);

        $diasGracia = ConfiguracionFinanzas::actual()->dias_gracia_mora;
        $tasa = TasaCambio::vigente('USD')?->tasa_x10000;
        $saldoMonedero = Monedero::query()->where('user_id', $deuda->representante_id)->value('saldo_centavos') ?? 0;

        return response()->json([
            'status' => 200,
            'data' => [
                ...DeudaResource::make($deuda)->conContexto($diasGracia, $tasa)->resolve(),
                'monedero_saldo_centavos' => (int) $saldoMonedero,
                'monedero_saldo' => Dinero::aDecimal((int) $saldoMonedero),
            ],
        ]);
    }

    public function abonar(StoreDeudaAbonoRequest $request, int $id, DeudaService $service): JsonResponse
    {
        $deuda = $this->buscarDeuda($id);
        $resultado = $service->registrarAbono($deuda, $request->validated(), $request->user());
        $diasGracia = ConfiguracionFinanzas::actual()->dias_gracia_mora;
        $tasa = TasaCambio::vigente('USD')?->tasa_x10000;

        return response()->json([
            'status' => 201,
            'msg' => __('finanzas.deuda_abono_registrado'),
            'data' => [
                'deuda' => DeudaResource::make($resultado['deuda'])->conContexto($diasGracia, $tasa)->resolve(),
                'abono' => DeudaAbonoResource::make($resultado['abono'])->resolve(),
            ],
        ], 201);
    }

    public function exonerar(MotivoDeudaRequest $request, int $id, DeudaService $service): JsonResponse
    {
        $deuda = $service->exonerar($this->buscarDeuda($id), $request->validated('motivo'), $request->user());
        $diasGracia = ConfiguracionFinanzas::actual()->dias_gracia_mora;
        $tasa = TasaCambio::vigente('USD')?->tasa_x10000;

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.deuda_exonerada'),
            'data' => DeudaResource::make($deuda)->conContexto($diasGracia, $tasa)->resolve(),
        ]);
    }

    public function anular(MotivoDeudaRequest $request, int $id, DeudaService $service): JsonResponse
    {
        $resultado = $service->anular($this->buscarDeuda($id), $request->validated('motivo'), $request->user());
        $diasGracia = ConfiguracionFinanzas::actual()->dias_gracia_mora;
        $tasa = TasaCambio::vigente('USD')?->tasa_x10000;

        return response()->json([
            'status' => 200,
            'msg' => __('finanzas.deuda_anulada'),
            'data' => [
                'deuda' => DeudaResource::make($resultado['deuda'])->conContexto($diasGracia, $tasa)->resolve(),
                'reversos_monedero_count' => $resultado['reversos_monedero_count'],
                'reversos_monedero_centavos' => $resultado['reversos_monedero_centavos'],
                'reversos_monedero' => Dinero::aDecimal($resultado['reversos_monedero_centavos']),
            ],
        ]);
    }

    private function buscarDeuda(int $id): Deuda
    {
        return Deuda::query()->find($id) ?? abort(response()->json([
            'status' => 404,
            'msg' => __('finanzas.deuda_no_encontrada'),
        ], 404));
    }
}
