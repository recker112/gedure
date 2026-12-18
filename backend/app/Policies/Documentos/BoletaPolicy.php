<?php

namespace App\Policies\Documentos;

use App\Enums\Permission;
use App\Enums\Role;
use App\Models\Academico\Seccion;
use App\Models\Documentos\Boleta;
use App\Models\Documentos\BoletaLote;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Control de acceso acotado para lectura y descarga de boletas PDF
 * (docs/fases/fase-4-documentos.md §6).
 *
 * Los usuarios con `generar`, `publicar` o `show` fuera del rol `profesor` ven
 * todas las secciones; un `profesor` con `documentos.boleta.show` queda acotado
 * a las secciones donde es docente guía.
 */
class BoletaPolicy
{
    public static function veTodas(User $user): bool
    {
        if ($user->can(Permission::DocumentosBoletaGenerar->value)
            || $user->can(Permission::DocumentosBoletaPublicar->value)) {
            return true;
        }

        return $user->can(Permission::DocumentosBoletaShow->value)
            && ! $user->hasRole(Role::Profesor->value);
    }

    public function verSeccion(User $user, Seccion $seccion): Response
    {
        if (self::veTodas($user)) {
            return Response::allow();
        }

        if (! $user->can(Permission::DocumentosBoletaShow->value)) {
            return Response::deny(__('permission.forbidden'));
        }

        return $seccion->docente_guia_id === $user->id
            ? Response::allow()
            : Response::deny(__('documentos.sin_acceso_boletas_seccion'));
    }

    public function verBoleta(User $user, Boleta $boleta): Response
    {
        $boleta->loadMissing('seccion');

        return $this->verSeccion($user, $boleta->seccion);
    }

    public function verLote(User $user, BoletaLote $lote): Response
    {
        $lote->loadMissing('seccion');

        return $this->verSeccion($user, $lote->seccion);
    }
}
