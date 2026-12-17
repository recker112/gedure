<?php

namespace App\Enums\Academico;

/**
 * Estado de una materia pendiente arrastrada en Media Técnica
 * (`materias_pendientes.estado`, docs/fases/fase-2-academico.md §2.10).
 */
enum EstadoMateriaPendiente: string
{
    case Pendiente = 'pendiente';
    case Aprobada = 'aprobada';
    case Reprobada = 'reprobada';

    public function label(): string
    {
        return __('academico.estado_materia_pendiente.'.$this->value);
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
