<?php

namespace App\Enums;

/**
 * Estado final de una guía (tour) vista por una persona.
 */
enum TourStatus: string
{
    case Completed = 'completed';
    case Dismissed = 'dismissed';
}
