<?php

namespace App\Enums\Usuarios;

/**
 * Sector de residencia (`estudiantes.sector`).
 */
enum Sector: string
{
    case Barrio = 'barrio';
    case Caserio = 'caserio';
    case Urbanizacion = 'urbanizacion';
    case ZonaResidencial = 'zona_residencial';
    case Otro = 'otro';

    public function label(): string
    {
        return __('usuarios.sector.'.$this->value);
    }
}
