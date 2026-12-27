<?php

namespace App\Enums\Finanzas;

enum EstadoPagoReportado: string
{
    case Pendiente = 'pendiente';
    case EnRevision = 'en_revision';
    case Verificado = 'verificado';
    case Rechazado = 'rechazado';
    case Cancelado = 'cancelado';

    public function admiteVerificacion(): bool
    {
        return $this === self::Pendiente || $this === self::EnRevision;
    }

    public function esCancelable(): bool
    {
        return $this === self::Pendiente || $this === self::EnRevision;
    }
}
