<?php

namespace App\Services\Finanzas;

use App\Enums\Finanzas\EstadoMovimientoBancario;
use App\Models\Finanzas\MovimientoBancario;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Consulta y gestión administrativa de movimientos bancarios importados
 * (docs/fases/fase-6-pagos.md §4.5 y §6.1).
 */
class MovimientoBancarioService
{
    /**
     * @param  array<string, mixed>  $filtros
     * @return LengthAwarePaginator<int, MovimientoBancario>
     */
    public function listar(array $filtros = [], int $perPage = 25): LengthAwarePaginator
    {
        $query = MovimientoBancario::query()
            ->with([
                'cuentaBancaria:id,banco_codigo,banco_nombre,numero_cuenta',
                'pagoReportado:id,movimiento_bancario_id,representante_id,referencia,estado',
                'pagoReportado.representante:id,name,username',
            ])
            ->orderByDesc('fecha_movimiento')
            ->orderByDesc('id');

        foreach (['cuenta_bancaria_id', 'conciliacion_id'] as $campo) {
            if (! empty($filtros[$campo])) {
                $query->where($campo, (int) $filtros[$campo]);
            }
        }

        if (! empty($filtros['estado']) && ($estado = EstadoMovimientoBancario::tryFrom((string) $filtros['estado'])) !== null) {
            $query->where('estado', $estado->value);
        }

        if (! empty($filtros['fecha_desde']) && is_string($filtros['fecha_desde'])) {
            $query->whereDate('fecha_movimiento', '>=', trim($filtros['fecha_desde']));
        }

        if (! empty($filtros['fecha_hasta']) && is_string($filtros['fecha_hasta'])) {
            $query->whereDate('fecha_movimiento', '<=', trim($filtros['fecha_hasta']));
        }

        if (! empty($filtros['search']) && is_string($filtros['search']) && ($texto = trim($filtros['search'])) !== '') {
            $like = '%'.addcslashes($texto, '\\%_').'%';
            $query->where(fn ($w) => $w
                ->where('referencia', 'like', $like)
                ->orWhere('referencia_normalizada', 'like', $like)
                ->orWhere('referencia_secundaria', 'like', $like)
                ->orWhere('descripcion', 'like', $like));
        }

        return $query->paginate($perPage);
    }

    public function ignorar(MovimientoBancario $movRef, string $motivo): MovimientoBancario
    {
        return DB::transaction(function () use ($movRef, $motivo): MovimientoBancario {
            /** @var MovimientoBancario $mov */
            $mov = MovimientoBancario::query()->whereKey($movRef->id)->lockForUpdate()->firstOrFail();
            if ($mov->estado !== EstadoMovimientoBancario::Disponible) {
                throw ValidationException::withMessages(['movimiento' => [__('finanzas.movimiento_no_ignorable')]]);
            }

            $mov->forceFill([
                'estado' => EstadoMovimientoBancario::Ignorado,
                'motivo_ignorado' => trim($motivo),
            ])->save();

            return $mov->fresh(['cuentaBancaria:id,banco_codigo,banco_nombre,numero_cuenta']);
        });
    }

    public function restaurar(MovimientoBancario $movRef): MovimientoBancario
    {
        return DB::transaction(function () use ($movRef): MovimientoBancario {
            /** @var MovimientoBancario $mov */
            $mov = MovimientoBancario::query()->whereKey($movRef->id)->lockForUpdate()->firstOrFail();
            if ($mov->estado !== EstadoMovimientoBancario::Ignorado) {
                throw ValidationException::withMessages(['movimiento' => [__('finanzas.movimiento_no_restaurable')]]);
            }

            $mov->forceFill([
                'estado' => EstadoMovimientoBancario::Disponible,
                'motivo_ignorado' => null,
            ])->save();

            return $mov->fresh(['cuentaBancaria:id,banco_codigo,banco_nombre,numero_cuenta']);
        });
    }
}
