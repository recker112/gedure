<?php

namespace App\Enums\Usuarios;

/**
 * Parentesco del representante con el estudiante (`estudiante_representante.parentesco`).
 */
enum Parentesco: string
{
    case Madre = 'madre';
    case Padre = 'padre';
    case Abuelo = 'abuelo';
    case Abuela = 'abuela';
    case Padrastro = 'padrastro';
    case Madrastra = 'madrastra';
    case Tio = 'tio';
    case Tia = 'tia';
    case Hermano = 'hermano';
    case Hermana = 'hermana';
    case Otro = 'otro';

    public function label(): string
    {
        return __('usuarios.parentesco.'.$this->value);
    }
}
