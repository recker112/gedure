<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\EstadoConciliacion;
use App\Enums\Finanzas\EstadoMovimientoBancario;
use App\Enums\Finanzas\FormatoEstadoCuenta;
use App\Events\Comunicacion\TrabajoActualizado;
use App\Jobs\Finanzas\ProcesarConciliacionBancaria;
use App\Models\Finanzas\ConciliacionBancaria;
use App\Models\Finanzas\CuentaBancaria;
use App\Models\Finanzas\MovimientoBancario;
use App\Models\User;
use App\Notifications\Sistema\TrabajoFinalizadoNotification;
use App\Services\Finanzas\Parsers\FilaMovimientoParseada;
use App\Services\Finanzas\Parsers\ParserEstadoCuentaFactory;
use App\Support\Dinero;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Orquesta la previsualización, carga, importación idempotente y conciliación
 * automática de estados de cuenta (docs/fases/fase-6-pagos.md §4.2 y §4.3).
 */
class ConciliacionBancariaService
{
    public function __construct(
        private readonly ParserEstadoCuentaFactory $parsers,
        private readonly EmparejadorPagosService $emparejador,
    ) {}

    public function hashDeduplicacion(
        int $cuentaId,
        string $fechaIso,
        string $referenciaNorm,
        int $montoCentavos,
        int $secuenciaEnArchivo,
    ): string {
        return hash('sha256', implode('|', [
            $cuentaId,
            $fechaIso,
            $referenciaNorm,
            $montoCentavos,
            $secuenciaEnArchivo,
        ]));
    }

    /** @return array<string, mixed> */
    public function previsualizar(
        CuentaBancaria $cuenta,
        UploadedFile $archivo,
        ?FormatoEstadoCuenta $formato = null,
    ): array {
        $formatoUsar = $formato ?? $cuenta->parser_formato;
        $extension = strtolower($archivo->getClientOriginalExtension() ?: pathinfo($archivo->getClientOriginalName(), PATHINFO_EXTENSION));
        $hashArchivo = hash_file('sha256', $archivo->getRealPath()) ?: '';

        $resultado = $this->parsers->resolver($formatoUsar)->parsear($archivo->getRealPath(), $extension, $cuenta);
        $conHashes = $this->asignarHashes($cuenta->id, $resultado->movimientos);

        $hashes = array_column($conHashes, 'hash');
        $existentes = $hashes === []
            ? []
            : MovimientoBancario::query()
                ->whereIn('hash_deduplicacion', $hashes)
                ->pluck('hash_deduplicacion')
                ->flip()
                ->all();

        $duplicados = 0;
        foreach ($conHashes as $item) {
            if (isset($existentes[$item['hash']])) {
                $duplicados++;
            }
        }

        $totalCreditos = count($conHashes);
        $muestra = array_map(fn (array $item) => [
            'fila' => $item['fila']->numeroFila,
            'fecha_movimiento' => $item['fila']->fechaMovimiento,
            'referencia' => $item['fila']->referencia,
            'referencia_secundaria' => $item['fila']->referenciaSecundaria,
            'banco_origen_codigo' => $item['fila']->bancoOrigenCodigo,
            'monto_ves_centavos' => $item['fila']->montoVesCentavos,
            'monto_ves' => Dinero::aDecimal($item['fila']->montoVesCentavos),
            'descripcion' => $item['fila']->descripcion,
            'duplicado' => isset($existentes[$item['hash']]),
        ], array_slice($conHashes, 0, 10));

        return [
            'formato_usado' => $resultado->formatoUsado,
            'columnas_detectadas' => $resultado->columnasDetectadas,
            'total_filas' => $resultado->totalFilas,
            'creditos_validos' => $totalCreditos,
            'nuevos_estimados' => $totalCreditos - $duplicados,
            'duplicados_estimados' => $duplicados,
            'filas_invalidas' => count($resultado->incidencias),
            'archivo_ya_cargado' => $hashArchivo !== '' && ConciliacionBancaria::query()
                ->where('cuenta_bancaria_id', $cuenta->id)
                ->where('archivo_hash', $hashArchivo)
                ->exists(),
            'muestra' => $muestra,
            'incidencias' => array_slice($resultado->incidencias, 0, 20),
        ];
    }

    public function encolar(
        CuentaBancaria $cuenta,
        UploadedFile $archivo,
        ?FormatoEstadoCuenta $formato,
        User $actor,
    ): ConciliacionBancaria {
        $formatoUsar = $formato ?? $cuenta->parser_formato;
        $extension = strtolower($archivo->getClientOriginalExtension() ?: pathinfo($archivo->getClientOriginalName(), PATHINFO_EXTENSION));
        $nombreSeguro = mb_substr(basename($archivo->getClientOriginalName()), 0, 255);
        $hashArchivo = hash_file('sha256', $archivo->getRealPath()) ?: '';
        $directorio = 'finanzas/estados-cuenta/'.now()->format('Y/m');
        $rutaRelativa = "{$directorio}/".Str::uuid()->toString().($extension !== '' ? ".{$extension}" : '');

        Storage::disk('local')->putFileAs($directorio, $archivo, basename($rutaRelativa));

        $conciliacion = ConciliacionBancaria::query()->create([
            'cuenta_bancaria_id' => $cuenta->id,
            'formato' => $formatoUsar,
            'archivo_nombre' => $nombreSeguro,
            'archivo_ruta' => $rutaRelativa,
            'archivo_hash' => $hashArchivo,
            'estado' => EstadoConciliacion::Pendiente,
            'subido_por' => $actor->id,
        ]);

        ProcesarConciliacionBancaria::dispatch($conciliacion->id);

        return $conciliacion->load(['cuentaBancaria:id,banco_codigo,banco_nombre,numero_cuenta', 'subidoPor:id,name,username']);
    }

    public function procesar(ConciliacionBancaria $conciliacion): void
    {
        $conciliacion->forceFill(['estado' => EstadoConciliacion::Procesando])->save();

        if ($conciliacion->subido_por !== null) {
            TrabajoActualizado::dispatch(
                userId: (int) $conciliacion->subido_por,
                tipo: 'conciliacion_bancaria',
                trabajoId: (int) $conciliacion->id,
                estado: EstadoConciliacion::Procesando->value,
                enCurso: true,
            );
        }

        $cuenta = $conciliacion->cuentaBancaria()->firstOrFail();
        $rutaAbsoluta = Storage::disk('local')->path($conciliacion->archivo_ruta);
        $extension = strtolower(pathinfo($conciliacion->archivo_ruta, PATHINFO_EXTENSION));

        $resultado = $this->parsers->resolver($conciliacion->formato)->parsear($rutaAbsoluta, $extension, $cuenta);
        $conHashes = $this->asignarHashes($cuenta->id, $resultado->movimientos);

        $nuevos = 0;
        $duplicados = 0;
        $incidencias = $resultado->incidencias;

        foreach ($conHashes as $item) {
            /** @var FilaMovimientoParseada $fila */
            $fila = $item['fila'];
            $hash = $item['hash'];

            if (MovimientoBancario::query()->where('hash_deduplicacion', $hash)->exists()) {
                $duplicados++;

                continue;
            }

            try {
                MovimientoBancario::query()->create([
                    'cuenta_bancaria_id' => $cuenta->id,
                    'conciliacion_id' => $conciliacion->id,
                    'fecha_movimiento' => $fila->fechaMovimiento,
                    'referencia' => $fila->referencia,
                    'referencia_normalizada' => $fila->referenciaNormalizada,
                    'referencia_secundaria' => $fila->referenciaSecundaria,
                    'referencia_secundaria_normalizada' => $fila->referenciaSecundariaNormalizada,
                    'banco_origen_codigo' => $fila->bancoOrigenCodigo,
                    'monto_ves_centavos' => $fila->montoVesCentavos,
                    'descripcion' => $fila->descripcion,
                    'hash_deduplicacion' => $hash,
                    'estado' => EstadoMovimientoBancario::Disponible,
                ]);
                $nuevos++;
            } catch (QueryException) {
                $duplicados++;
            }
        }

        $emparejamiento = $this->emparejador->emparejarCuenta($cuenta->id);
        foreach ($emparejamiento['incidencias'] as $inc) {
            $incidencias[] = [
                'fila' => null,
                'pago_id' => $inc['pago_id'],
                'referencia' => $inc['referencia'],
                'motivo' => $inc['motivo'],
            ];
        }

        $conciliacion->forceFill([
            'estado' => EstadoConciliacion::Completado,
            'total_filas' => $resultado->totalFilas,
            'movimientos_nuevos' => $nuevos,
            'movimientos_duplicados' => $duplicados,
            'pagos_conciliados' => $emparejamiento['conciliados'],
            'pagos_ambiguos' => $emparejamiento['ambiguos'],
            'filas_invalidas' => count($resultado->incidencias),
            'detalle_incidencias' => array_slice($incidencias, 0, 50),
            'completado_at' => now(),
            'error' => null,
        ])->save();

        if ($conciliacion->subido_por !== null) {
            TrabajoActualizado::dispatch(
                userId: (int) $conciliacion->subido_por,
                tipo: 'conciliacion_bancaria',
                trabajoId: (int) $conciliacion->id,
                estado: EstadoConciliacion::Completado->value,
                enCurso: false,
                resumen: [
                    'movimientos_nuevos' => $nuevos,
                    'pagos_conciliados' => $emparejamiento['conciliados'],
                    'pagos_ambiguos' => $emparejamiento['ambiguos'],
                ],
            );

            $actor = User::query()->whereKey($conciliacion->subido_por)->whereNull('suspended_at')->first();
            if ($actor !== null) {
                $actor->notify(new TrabajoFinalizadoNotification(
                    tipo: 'conciliacion_bancaria',
                    trabajoId: (int) $conciliacion->id,
                    estado: EstadoConciliacion::Completado->value,
                    mensaje: "Conciliación «{$conciliacion->archivo_nombre}» completada: {$nuevos} movimientos nuevos y {$emparejamiento['conciliados']} pagos conciliados.",
                    destino: '/gedure/finanzas/pagos?tab=conciliacion',
                    esError: false,
                ));
            }
        }
    }

    /**
     * @param  array<string, mixed>  $filtros
     * @return LengthAwarePaginator<int, ConciliacionBancaria>
     */
    public function listar(array $filtros = [], int $perPage = 20): LengthAwarePaginator
    {
        $query = ConciliacionBancaria::query()
            ->with(['cuentaBancaria:id,banco_codigo,banco_nombre,numero_cuenta', 'subidoPor:id,name,username'])
            ->orderByDesc('id');

        if (! empty($filtros['cuenta_bancaria_id'])) {
            $query->where('cuenta_bancaria_id', (int) $filtros['cuenta_bancaria_id']);
        }

        if (! empty($filtros['estado']) && ($estado = EstadoConciliacion::tryFrom((string) $filtros['estado'])) !== null) {
            $query->where('estado', $estado->value);
        }

        return $query->paginate($perPage);
    }

    /**
     * @param  list<FilaMovimientoParseada>  $movimientos
     * @return list<array{fila: FilaMovimientoParseada, hash: string}>
     */
    private function asignarHashes(int $cuentaId, array $movimientos): array
    {
        $secuencias = [];
        $resultado = [];

        foreach ($movimientos as $mov) {
            $clave = "{$mov->fechaMovimiento}|{$mov->referenciaNormalizada}|{$mov->montoVesCentavos}";
            $secuencias[$clave] = ($secuencias[$clave] ?? 0) + 1;

            $resultado[] = [
                'fila' => $mov,
                'hash' => $this->hashDeduplicacion(
                    $cuentaId,
                    $mov->fechaMovimiento,
                    $mov->referenciaNormalizada,
                    $mov->montoVesCentavos,
                    $secuencias[$clave],
                ),
            ];
        }

        return $resultado;
    }
}
