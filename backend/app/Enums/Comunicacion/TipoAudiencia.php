<?php

namespace App\Enums\Comunicacion;

enum TipoAudiencia: string
{
    case Todos = 'todos';
    case Roles = 'roles';
    case Plan = 'plan';
    case Grado = 'grado';
    case Seccion = 'seccion';
}
