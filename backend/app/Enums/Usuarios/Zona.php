<?php

namespace App\Enums\Usuarios;

/**
 * Zona de residencia (`estudiantes.zona`).
 */
enum Zona: string
{
    case Rural = 'rural';
    case Urbana = 'urbana';

    public function label(): string
    {
        return __('usuarios.zona.'.$this->value);
    }
}
