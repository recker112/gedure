<?php

namespace App\Http\Resources\Finanzas;

use App\Enums\Finanzas\Moneda;
use App\Models\Finanzas\Deuda;
use App\Support\Dinero;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Deuda */
class DeudaResource extends JsonResource
{
    private int $diasGracia = 5;

    private ?int $tasaVigenteX10000 = null;

    public function conContexto(int $diasGracia, ?int $tasaVigenteX10000): self
    {
        $this->diasGracia = $diasGracia;
        $this->tasaVigenteX10000 = $tasaVigenteX10000;

        return $this;
    }

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $saldoCentavos = $this->saldoPendienteCentavos();
        $equivalenteVes = ($this->moneda === Moneda::Usd && $this->tasaVigenteX10000 !== null)
            ? Dinero::usdAVes($saldoCentavos, $this->tasaVigenteX10000)
            : null;

        return [
            'id' => $this->id,
            'lote_id' => $this->lote_id,
            'concepto_id' => $this->concepto_id,
            'periodo_escolar_id' => $this->periodo_escolar_id,
            'estudiante_id' => $this->estudiante_id,
            'representante_id' => $this->representante_id,
            'tipo' => $this->tipo->value,
            'descripcion' => $this->descripcion,
            'mes_correspondiente' => $this->mes_correspondiente,
            'moneda' => $this->moneda->value,
            'monto_original_centavos' => $this->monto_original_centavos,
            'monto_original' => Dinero::aDecimal($this->monto_original_centavos),
            'descuento_centavos' => $this->descuento_centavos,
            'descuento' => Dinero::aDecimal($this->descuento_centavos),
            'monto_centavos' => $this->monto_centavos,
            'monto' => Dinero::aDecimal($this->monto_centavos),
            'pagado_centavos' => $this->pagado_centavos,
            'pagado' => Dinero::aDecimal($this->pagado_centavos),
            'saldo_pendiente_centavos' => $saldoCentavos,
            'saldo_pendiente' => Dinero::aDecimal($saldoCentavos),
            'equivalente_ves_centavos' => $equivalenteVes,
            'equivalente_ves' => $equivalenteVes !== null ? Dinero::aDecimal($equivalenteVes) : null,
            'estado' => $this->estado->value,
            'vencida' => $this->estaVencida($this->diasGracia),
            'fecha_emision' => $this->fecha_emision->toDateString(),
            'fecha_vencimiento' => $this->fecha_vencimiento->toDateString(),
            'pagada_at' => $this->pagada_at?->toJSON(),
            'motivo_ajuste' => $this->motivo_ajuste,
            'anulada_at' => $this->anulada_at?->toJSON(),
            'estudiante' => $this->whenLoaded('estudiante', fn () => $this->estudiante ? [
                'id' => $this->estudiante->id,
                'cedula' => $this->estudiante->nacionalidad->value.'-'.$this->estudiante->cedula,
                'nombre' => $this->estudiante->nombreCompleto(),
                'becado' => (bool) $this->estudiante->becado,
            ] : null),
            'representante' => $this->whenLoaded('representante', fn () => $this->representante ? [
                'id' => $this->representante->id,
                'name' => $this->representante->name,
                'username' => $this->representante->username,
                'email' => $this->representante->email,
            ] : null),
            'periodo' => $this->whenLoaded('periodoEscolar', fn () => $this->periodoEscolar ? [
                'id' => $this->periodoEscolar->id,
                'nombre' => $this->periodoEscolar->nombre,
            ] : null),
            'concepto' => $this->whenLoaded('concepto', fn () => $this->concepto ? [
                'id' => $this->concepto->id,
                'nombre' => $this->concepto->nombre,
                'tipo' => $this->concepto->tipo->value,
            ] : null),
            'abonos' => $this->whenLoaded('abonos', fn () => DeudaAbonoResource::collection($this->abonos)->resolve()),
            'created_at' => $this->created_at?->toJSON(),
        ];
    }
}
