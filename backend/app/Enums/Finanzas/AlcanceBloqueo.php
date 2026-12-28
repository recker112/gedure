<?php

namespace App\Enums\Finanzas;

/** Alcance de evaluación de deudas vencidas para retener boletas y calificaciones. */
enum AlcanceBloqueo: string
{
    case Estudiante = 'estudiante';
    case Representante = 'representante';
}
