<?php

namespace App\Http\Resources\Comunicacion;

use App\Models\Comunicacion\Comunicado;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Comunicado
 */
class ComunicadoResource extends JsonResource
{
    private string $contexto = 'admin';

    public static function paraContexto(Comunicado $comunicado, string $contexto): array
    {
        $resource = new self($comunicado);
        $resource->contexto = $contexto;

        return $resource->toArray(request());
    }

    /**
     * @param  iterable<int, Comunicado>  $comunicados
     * @return list<array<string, mixed>>
     */
    public static function coleccionParaContexto(iterable $comunicados, string $contexto): array
    {
        $items = [];
        foreach ($comunicados as $comunicado) {
            $items[] = self::paraContexto($comunicado, $contexto);
        }

        return $items;
    }

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $base = [
            'id' => $this->id,
            'titulo' => $this->titulo,
            'cuerpo' => $this->cuerpo,
            'prioridad' => $this->prioridad->value,
            'estado' => $this->estado->value,
            'audiencia_tipo' => $this->audiencia_tipo->value,
            'publicado_at' => $this->publicado_at?->toIso8601String(),
            'creado_por' => $this->relationLoaded('creadoPor') && $this->creadoPor !== null ? [
                'id' => $this->creadoPor->id,
                'name' => $this->creadoPor->name,
                'username' => $this->creadoPor->username,
            ] : null,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];

        if ($this->contexto === 'cartelera') {
            $lectura = $this->relationLoaded('lecturas') ? $this->lecturas->first() : null;

            return [
                ...$base,
                'leido_at' => $lectura?->leido_at?->toIso8601String(),
            ];
        }

        return [
            ...$base,
            'audiencia_config' => $this->audiencia_config,
            'enviar_correo' => (bool) $this->enviar_correo,
            'total_destinatarios' => (int) $this->total_destinatarios,
            'enviados_count' => (int) $this->enviados_count,
            'leidos_count' => (int) ($this->leidos_count ?? 0),
        ];
    }
}
