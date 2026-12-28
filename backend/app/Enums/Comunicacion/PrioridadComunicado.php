<?php

namespace App\Enums\Comunicacion;

enum PrioridadComunicado: string
{
    case Normal = 'normal';
    case Importante = 'importante';
    case Urgente = 'urgente';
}
