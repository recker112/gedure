<?php

namespace App\Enums\Comunicacion;

enum CategoriaNoticia: string
{
    case Institucional = 'institucional';
    case MediaTecnica = 'media_tecnica';
    case Pastoral = 'pastoral';
    case Academico = 'academico';
    case CentroTaller = 'centro_taller';
    case Aviso = 'aviso';
}
