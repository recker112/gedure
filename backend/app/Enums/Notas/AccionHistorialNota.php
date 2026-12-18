<?php

namespace App\Enums\Notas;

/**
 * Acción registrada en la bitácora inmutable `notas_historial`.
 */
enum AccionHistorialNota: string
{
    case Creada = 'creada';
    case Actualizada = 'actualizada';
    case Corregida = 'corregida';
    case VolcadaCuaderno = 'volcada_cuaderno';

    public function label(): string
    {
        return __('notas.accion_historial.'.$this->value);
    }
}
