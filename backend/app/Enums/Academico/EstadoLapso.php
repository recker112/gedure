<?php

namespace App\Enums\Academico;

/**
 * Ciclo de vida de un lapso (`lapsos.estado`,
 * docs/fases/fase-2-academico.md §2.2).
 */
enum EstadoLapso: string
{
    case Pendiente = 'pendiente';
    case Activo = 'activo';
    case Cerrado = 'cerrado';

    public function label(): string
    {
        return __('academico.estado_lapso.'.$this->value);
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
