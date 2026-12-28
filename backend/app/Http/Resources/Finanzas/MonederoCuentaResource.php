<?php

namespace App\Http\Resources\Finanzas;

use App\Models\User;
use App\Support\Dinero;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class MonederoCuentaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $saldoCentavos = $this->monedero?->saldo_centavos ?? 0;

        return [
            'user_id' => $this->id,
            'name' => $this->name,
            'username' => $this->username,
            'email' => $this->email,
            'roles' => $this->whenLoaded('roles', fn () => $this->roles->pluck('name')->values()->all()),
            'moneda' => 'USD',
            'saldo_centavos' => $saldoCentavos,
            'saldo' => Dinero::aDecimal($saldoCentavos),
            'monedero_actualizado_at' => $this->monedero?->updated_at?->toJSON(),
        ];
    }
}
