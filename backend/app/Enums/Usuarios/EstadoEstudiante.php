<?php

namespace App\Enums\Usuarios;

/**
 * Estado del estudiante (`estudiantes.estado`): lo cambian personas
 * (docs/fases/fase-1-usuarios.md §2.3).
 */
enum EstadoEstudiante: string
{
    case Activo = 'activo';
    case Retirado = 'retirado';
    case Egresado = 'egresado';

    public function label(): string
    {
        return __('usuarios.estado_estudiante.'.$this->value);
    }
}
