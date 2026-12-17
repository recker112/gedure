<?php

namespace App\Enums\Academico;

/**
 * Estado de una inscripción en un periodo escolar (`inscripciones.estado`,
 * docs/fases/fase-2-academico.md §2.9).
 */
enum EstadoInscripcion: string
{
    case Activa = 'activa';
    case Promovida = 'promovida';
    case Repitiente = 'repitiente';
    case Egresada = 'egresada';
    case Retirada = 'retirada';

    public function label(): string
    {
        return __('academico.estado_inscripcion.'.$this->value);
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
