<?php

namespace App\Http\Resources\Comunicacion;

use App\Models\Comunicacion\ReporteSoporte;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ReporteSoporte
 */
class ReporteSoporteResource extends JsonResource
{
    private string $contexto = 'admin';

    public static function paraContexto(ReporteSoporte $reporte, string $contexto): array
    {
        $resource = new self($reporte);
        $resource->contexto = $contexto;

        return $resource->toArray(request());
    }

    /**
     * @param  iterable<int, ReporteSoporte>  $reportes
     * @return list<array<string, mixed>>
     */
    public static function coleccionParaContexto(iterable $reportes, string $contexto): array
    {
        $items = [];
        foreach ($reportes as $reporte) {
            $items[] = self::paraContexto($reporte, $contexto);
        }

        return $items;
    }

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $base = [
            'id' => $this->id,
            'codigo' => $this->codigo,
            'origen' => $this->origen->value,
            'categoria' => $this->categoria->value,
            'asunto' => $this->asunto,
            'mensaje' => $this->mensaje,
            'estado' => $this->estado->value,
            'respuesta' => $this->respuesta,
            'respondido_at' => $this->respondido_at?->toIso8601String(),
            'atendido_por' => $this->relationLoaded('atendidoPor') && $this->atendidoPor !== null ? [
                'id' => $this->atendidoPor->id,
                'name' => $this->atendidoPor->name,
                'username' => $this->atendidoPor->username,
            ] : null,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];

        if ($this->contexto === 'usuario') {
            return [
                ...$base,
                'ruta_origen' => $this->ruta_origen,
            ];
        }

        return [
            ...$base,
            'ruta_origen' => $this->ruta_origen,
            'user_agent' => $this->user_agent,
            'user' => $this->relationLoaded('user') && $this->user !== null ? [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'username' => $this->user->username,
                'email' => $this->user->email,
            ] : null,
            'nombre_contacto' => $this->nombre_contacto,
            'email_contacto' => $this->email_contacto,
            'telefono_contacto' => $this->telefono_contacto,
        ];
    }
}
