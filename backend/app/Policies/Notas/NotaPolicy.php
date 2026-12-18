<?php

namespace App\Policies\Notas;

use App\Enums\Academico\NivelEducativo;
use App\Enums\Permission;
use App\Models\Academico\Materia;
use App\Models\Academico\Seccion;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Control de acceso acotado para profesores sobre planillas de notas,
 * cuadernos, sábanas y calificación final de Primaria
 * (docs/fases/fase-3-notas.md §3.3).
 */
class NotaPolicy
{
    /** Si el usuario tiene visibilidad global de todas las notas del plantel. */
    public static function veTodas(User $user): bool
    {
        return $user->can(Permission::NotasNotaShow->value)
            || $user->can(Permission::NotasNotaCorregir->value);
    }

    /** Ver una planilla o cuaderno `(sección, materia)`. */
    public function verPlanilla(User $user, Seccion $seccion, Materia $materia): Response
    {
        if (self::veTodas($user)) {
            return Response::allow();
        }

        if (! $user->can(Permission::NotasNotaUpdate->value)) {
            return Response::deny(__('permission.forbidden'));
        }

        return $this->esProfesorDeMateria($user, $seccion, $materia)
            ? Response::allow()
            : Response::deny(__('notas.sin_acceso_planilla'));
    }

    /** Cargar o modificar notas / cuaderno en `(sección, materia)`. */
    public function cargarPlanilla(User $user, Seccion $seccion, Materia $materia): Response
    {
        if (! $user->can(Permission::NotasNotaUpdate->value)) {
            return Response::deny(__('permission.forbidden'));
        }

        if (self::veTodas($user)) {
            return Response::allow();
        }

        return $this->esProfesorDeMateria($user, $seccion, $materia)
            ? Response::allow()
            : Response::deny(__('notas.sin_acceso_planilla'));
    }

    /** Ver historial o sábana de una sección. */
    public function verSeccion(User $user, Seccion $seccion): Response
    {
        if (self::veTodas($user)) {
            return Response::allow();
        }

        if (! $user->can(Permission::NotasNotaUpdate->value)) {
            return Response::deny(__('permission.forbidden'));
        }

        $esMia = $seccion->docente_guia_id === $user->id
            || $seccion->asignaciones()->where('profesor_id', $user->id)->exists();

        return $esMia
            ? Response::allow()
            : Response::deny(__('notas.sin_acceso_seccion'));
    }

    /** Confirmar calificación final anual de Primaria (docente guía o admin). */
    public function confirmarFinalPrimaria(User $user, Seccion $seccion): Response
    {
        if (! $user->can(Permission::NotasNotaUpdate->value)) {
            return Response::deny(__('permission.forbidden'));
        }

        if (self::veTodas($user) || $seccion->docente_guia_id === $user->id) {
            return Response::allow();
        }

        return Response::deny(__('notas.sin_acceso_final_primaria'));
    }

    /**
     * Un profesor tiene acceso a `(sección, materia)` si posee una `Asignacion`
     * en ella o, en Primaria, si es el docente guía de la sección.
     */
    private function esProfesorDeMateria(User $user, Seccion $seccion, Materia $materia): bool
    {
        if ($seccion->asignaciones()->where('materia_id', $materia->id)->where('profesor_id', $user->id)->exists()) {
            return true;
        }

        $seccion->loadMissing('grado.planEstudio');

        return $seccion->grado?->planEstudio?->nivel === NivelEducativo::Primaria
            && $seccion->docente_guia_id === $user->id;
    }
}
