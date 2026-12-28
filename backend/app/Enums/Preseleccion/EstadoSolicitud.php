<?php

namespace App\Enums\Preseleccion;

/**
 * Estado de una solicitud de preselección (`solicitudes_preseleccion.estado`,
 * docs/fases/fase-8-preseleccion.md §3.3).
 */
enum EstadoSolicitud: string
{
    case Pendiente = 'pendiente';
    case EnRevision = 'en_revision';
    case Citado = 'citado';
    case ListaEspera = 'lista_espera';
    case Aceptada = 'aceptada';
    case Rechazada = 'rechazada';
    case Cancelada = 'cancelada';

    public function label(): string
    {
        return __('preseleccion.estado_solicitud.'.$this->value);
    }

    public function esTerminal(): bool
    {
        return match ($this) {
            self::Aceptada, self::Rechazada, self::Cancelada => true,
            default => false,
        };
    }

    public function esActiva(): bool
    {
        return ! $this->esTerminal();
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    /** @return list<string> */
    public static function activas(): array
    {
        return array_values(array_map(
            fn (self $case) => $case->value,
            array_filter(self::cases(), fn (self $case) => $case->esActiva()),
        ));
    }
}
