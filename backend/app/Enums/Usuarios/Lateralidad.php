<?php

namespace App\Enums\Usuarios;

/**
 * Lateralidad del estudiante (`estudiantes.lateralidad`).
 */
enum Lateralidad: string
{
    case Derecho = 'derecho';
    case Zurdo = 'zurdo';
    case Ambidiestro = 'ambidiestro';

    public function label(): string
    {
        return __('usuarios.lateralidad.'.$this->value);
    }
}
