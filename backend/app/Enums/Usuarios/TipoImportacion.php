<?php

namespace App\Enums\Usuarios;

/**
 * Tipo de importación masiva (`importaciones.tipo`,
 * docs/fases/fase-1-usuarios.md §2.6 y §4.7).
 */
enum TipoImportacion: string
{
    case RepresentantesEstudiantes = 'representantes_estudiantes';
    case Personal = 'personal';

    public function label(): string
    {
        return __('usuarios.tipo_importacion.'.$this->value);
    }
}
