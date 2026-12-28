<?php

namespace App\Enums\Documentos;

/**
 * Estado de un proceso de generación en cola (`boleta_lotes.estado` y
 * `documentos_emitidos.estado`).
 */
enum EstadoLoteDocumento: string
{
    case Pendiente = 'pendiente';
    case Procesando = 'procesando';
    case Completado = 'completado';
    case Fallido = 'fallido';

    public function estaEnCurso(): bool
    {
        return $this === self::Pendiente || $this === self::Procesando;
    }

    public function label(): string
    {
        return match ($this) {
            self::Pendiente => 'En cola',
            self::Procesando => 'Generando',
            self::Completado => 'Completado',
            self::Fallido => 'Fallido',
        };
    }
}
