<?php

namespace App\Models\Usuarios;

use App\Enums\Usuarios\Parentesco;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Relations\Pivot;

/**
 * Pivote `estudiante_representante` (docs/fases/fase-1-usuarios.md §2.4 y §2.7).
 */
#[Table('estudiante_representante')]
class Representacion extends Pivot
{
    public $incrementing = true;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'parentesco' => Parentesco::class,
            'principal' => 'boolean',
        ];
    }
}
