<?php

namespace App\Http\Resources\Finanzas;

use App\Models\Finanzas\ConciliacionBancaria;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ConciliacionBancaria */
class ConciliacionBancariaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'cuenta_bancaria_id' => $this->cuenta_bancaria_id,
            'formato' => $this->formato->value,
            'archivo_nombre' => $this->archivo_nombre,
            'archivo_hash' => $this->archivo_hash,
            'estado' => $this->estado->value,
            'total_filas' => $this->total_filas,
            'movimientos_nuevos' => $this->movimientos_nuevos,
            'movimientos_duplicados' => $this->movimientos_duplicados,
            'pagos_conciliados' => $this->pagos_conciliados,
            'pagos_ambiguos' => $this->pagos_ambiguos,
            'filas_invalidas' => $this->filas_invalidas,
            'detalle_incidencias' => $this->detalle_incidencias ?? [],
            'error' => $this->error,
            'cuenta_bancaria' => $this->whenLoaded('cuentaBancaria', fn () => $this->cuentaBancaria ? [
                'id' => $this->cuentaBancaria->id,
                'banco_codigo' => $this->cuentaBancaria->banco_codigo,
                'banco_nombre' => $this->cuentaBancaria->banco_nombre,
                'numero_cuenta' => $this->cuentaBancaria->numero_cuenta,
            ] : null),
            'subido_por' => $this->whenLoaded('subidoPor', fn () => $this->subidoPor ? [
                'id' => $this->subidoPor->id,
                'name' => $this->subidoPor->name,
                'username' => $this->subidoPor->username,
            ] : null),
            'completado_at' => $this->completado_at?->toJSON(),
            'created_at' => $this->created_at?->toJSON(),
        ];
    }
}
