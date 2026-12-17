<?php

use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Models\User;
use App\Models\Usuarios\Estudiante;

/**
 * Helpers compartidos para tests del módulo Usuarios (estudiantes y vínculos,
 * docs/fases/fase-1-usuarios.md §7).
 */

/** Crea un estudiante vinculado a `$representante` (le asigna el rol si falta). */
function estudianteDe(
    User $representante,
    array $atributos = [],
    Parentesco $parentesco = Parentesco::Madre,
    bool $principal = true,
): Estudiante {
    if (! $representante->hasRole(Role::Representante)) {
        $representante->assignRole(Role::Representante);
    }

    $estudiante = Estudiante::factory()->create($atributos);
    $estudiante->representantes()->attach($representante->id, [
        'parentesco' => $parentesco->value,
        'principal' => $principal,
    ]);

    return $estudiante->fresh('representantes');
}

/** Crea un representante y lo vincula con los estudiantes dados. */
function representanteCon(Estudiante ...$estudiantes): User
{
    $representante = usuarioCon(Role::Representante);

    foreach ($estudiantes as $estudiante) {
        $estudiante->representantes()->attach($representante->id, [
            'parentesco' => Parentesco::Padre->value,
            'principal' => ! $estudiante->representantes()->wherePivot('principal', true)->exists(),
        ]);
    }

    return $representante->fresh('estudiantes');
}
