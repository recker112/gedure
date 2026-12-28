<?php

namespace App\Enums\Usuarios;

/**
 * Condición de la vivienda (`estudiantes.condicion_vivienda`).
 */
enum CondicionVivienda: string
{
    case AlCuido = 'al_cuido';
    case Alquilada = 'alquilada';
    case PropiaPagada = 'propia_pagada';
    case PropiaPagandose = 'propia_pagandose';
    case Otro = 'otro';

    public function label(): string
    {
        return __('usuarios.condicion_vivienda.'.$this->value);
    }
}
