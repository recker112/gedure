<?php

namespace App\Enums\Usuarios;

/**
 * Estado individual de cada fila procesada (`importacion_filas.estado`,
 * docs/fases/fase-1-usuarios.md §2.6).
 */
enum EstadoFilaImportacion: string
{
    case Valida = 'valida';
    case Error = 'error';
    case Aplicada = 'aplicada';
    case Fallida = 'fallida';
    case Omitida = 'omitida';

    public function label(): string
    {
        return __('usuarios.estado_fila_importacion.'.$this->value);
    }
}
