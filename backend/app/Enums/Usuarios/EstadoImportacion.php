<?php

namespace App\Enums\Usuarios;

/**
 * Estado del ciclo de vida de una importación (`importaciones.estado`,
 * docs/fases/fase-1-usuarios.md §2.6).
 */
enum EstadoImportacion: string
{
    case Validando = 'validando';
    case Validada = 'validada';
    case Aplicando = 'aplicando';
    case Completada = 'completada';
    case Fallida = 'fallida';
    case Descartada = 'descartada';

    public function label(): string
    {
        return __('usuarios.estado_importacion.'.$this->value);
    }
}
