<?php

namespace App\Http\Resources\Finanzas;

use App\Models\Finanzas\CuentaBancaria;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin CuentaBancaria */
class CuentaBancariaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'banco_codigo' => $this->banco_codigo,
            'banco_nombre' => $this->banco_nombre,
            'titular' => $this->titular,
            'rif_titular' => $this->rif_titular,
            'numero_cuenta' => $this->numero_cuenta,
            'tipo_cuenta' => $this->tipo_cuenta?->value,
            'acepta_transferencia' => $this->acepta_transferencia,
            'acepta_pago_movil' => $this->acepta_pago_movil,
            'pago_movil_telefono' => $this->pago_movil_telefono,
            'pago_movil_documento' => $this->pago_movil_documento,
            'parser_formato' => $this->parser_formato->value,
            'parser_config' => $this->parser_config,
            'activa' => $this->activa,
            'instrucciones' => $this->instrucciones,
            'created_at' => $this->created_at?->toJSON(),
            'updated_at' => $this->updated_at?->toJSON(),
        ];
    }
}
