<?php

namespace App\Enums\Usuarios;

/**
 * Nacionalidad del estudiante (`estudiantes.nacionalidad`, `char(1)`).
 */
enum Nacionalidad: string
{
    case Venezolana = 'V';
    case Extranjera = 'E';

    public function label(): string
    {
        return __('usuarios.nacionalidad.'.$this->value);
    }
}
