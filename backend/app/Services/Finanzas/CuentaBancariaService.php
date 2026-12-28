<?php

namespace App\Services\Finanzas;

use App\Models\Finanzas\CuentaBancaria;
use Illuminate\Database\Eloquent\Collection;

/**
 * Gestión de cuentas bancarias receptoras del plantel
 * (docs/fases/fase-6-pagos.md §3.2 y §6.1).
 */
class CuentaBancariaService
{
    /**
     * @param  array<string, mixed>  $filtros
     * @return Collection<int, CuentaBancaria>
     */
    public function listar(array $filtros = []): Collection
    {
        $query = CuentaBancaria::query()
            ->orderByDesc('activa')
            ->orderBy('banco_nombre')
            ->orderBy('id');

        if (array_key_exists('activa', $filtros) && $filtros['activa'] !== null && $filtros['activa'] !== '') {
            $activa = filter_var($filtros['activa'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($activa !== null) {
                $query->where('activa', $activa);
            }
        }

        if (! empty($filtros['search']) && is_string($filtros['search']) && ($texto = trim($filtros['search'])) !== '') {
            $like = '%'.addcslashes($texto, '\\%_').'%';
            $query->where(fn ($w) => $w
                ->where('banco_nombre', 'like', $like)
                ->orWhere('banco_codigo', 'like', $like)
                ->orWhere('titular', 'like', $like)
                ->orWhere('numero_cuenta', 'like', $like)
                ->orWhere('pago_movil_telefono', 'like', $like));
        }

        return $query->get();
    }

    /** @param array<string, mixed> $datos */
    public function crear(array $datos): CuentaBancaria
    {
        return CuentaBancaria::query()->create([
            ...$datos,
            'activa' => (bool) ($datos['activa'] ?? true),
        ]);
    }

    /** @param array<string, mixed> $datos */
    public function actualizar(CuentaBancaria $cuenta, array $datos): CuentaBancaria
    {
        $cuenta->fill($datos)->save();

        return $cuenta->fresh();
    }
}
