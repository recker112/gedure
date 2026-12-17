<?php

namespace App\Enums\Academico;

/**
 * Escala de evaluación del plan de estudio (`planes_estudio.escala`,
 * docs/fases/fase-2-academico.md §2.3).
 */
enum EscalaEvaluacion: string
{
    case Literal = 'literal';
    case Numerica = 'numerica';

    public function label(): string
    {
        return __('academico.escala_evaluacion.'.$this->value);
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
