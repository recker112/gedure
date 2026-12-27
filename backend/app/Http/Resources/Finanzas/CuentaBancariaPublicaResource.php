<?php

namespace App\Http\Resources\Finanzas;

use App\Models\Finanzas\CuentaBancaria;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Datos públicos (para representantes) de una cuenta bancaria receptora, sin
 * exponer `parser_formato` ni `parser_config`.
 *
 * @mixin CuentaBancaria
 */
class CuentaBancariaPublicaResource extends JsonResource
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
            'instrucciones' => $this->instrucciones,
        ];
    }
}
