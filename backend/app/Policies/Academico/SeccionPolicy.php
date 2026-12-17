<?php

namespace App\Policies\Academico;

use App\Enums\Permission;
use App\Models\Academico\Seccion;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Visibilidad de secciones para profesores (docs/fases/fase-2-academico.md §3,
 * decisión 4).
 *
 * Un usuario con `academico.seccion.update` o `academico.inscripcion.show` (y
 * cualquier `owner` vía `Gate::before`) ve todas las secciones. Quien solo
 * tiene `academico.seccion.show` (como el rol `profesor`) únicamente ve las
 * secciones donde tiene al menos una asignación o es docente guía.
 */
class SeccionPolicy
{
    /** Si el usuario tiene visión global de todas las secciones del plantel. */
    public static function veTodas(User $user): bool
    {
        return $user->can(Permission::AcademicoSeccionUpdate->value)
            || $user->can(Permission::AcademicoInscripcionShow->value);
    }

    public function view(User $user, Seccion $seccion): Response
    {
        if (! $user->can(Permission::AcademicoSeccionShow->value)) {
            return Response::deny(__('permission.forbidden'));
        }

        if (self::veTodas($user)) {
            return Response::allow();
        }

        $esMia = $seccion->docente_guia_id === $user->id
            || $seccion->asignaciones()->where('profesor_id', $user->id)->exists();

        return $esMia
            ? Response::allow()
            : Response::deny(__('academico.seccion_sin_acceso'));
    }
}
