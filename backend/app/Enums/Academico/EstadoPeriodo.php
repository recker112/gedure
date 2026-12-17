<?php

namespace App\Enums\Academico;

/**
 * Ciclo de vida de un periodo escolar (`periodos_escolares.estado`,
 * docs/fases/fase-2-academico.md §2.1).
 */
enum EstadoPeriodo: string
{
    case Borrador = 'borrador';
    case Activo = 'activo';
    case Cerrado = 'cerrado';

    public function label(): string
    {
        return __('academico.estado_periodo.'.$this->value);
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
