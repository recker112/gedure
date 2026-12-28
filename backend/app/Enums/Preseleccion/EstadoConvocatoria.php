<?php

namespace App\Enums\Preseleccion;

/**
 * Estado de una convocatoria de preselección (`convocatorias_preseleccion.estado`,
 * docs/fases/fase-8-preseleccion.md §3.1).
 */
enum EstadoConvocatoria: string
{
    case Borrador = 'borrador';
    case Abierta = 'abierta';
    case Cerrada = 'cerrada';

    public function label(): string
    {
        return __('preseleccion.estado_convocatoria.'.$this->value);
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
