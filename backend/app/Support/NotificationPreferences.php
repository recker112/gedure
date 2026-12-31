<?php

namespace App\Support;

use App\Enums\Permission;
use App\Enums\Role;
use App\Models\User;

/**
 * Catálogo central de preferencias de notificaciones por usuario.
 *
 * Evalúa qué tipos de `GedureNotification` puede activar o silenciar cada
 * persona según sus roles/permisos actuales y si el usuario mantiene habilitado
 * un `type` concreto (por defecto `true` cuando no hay preferencia guardada).
 */
final class NotificationPreferences
{
    /**
     * @return list<string>
     */
    public static function tiposConfigurables(): array
    {
        return array_keys(self::definiciones());
    }

    public static function estaHabilitada(User $user, string $type): bool
    {
        if (! array_key_exists($type, self::definiciones())) {
            return true;
        }

        $prefs = $user->notification_preferences;
        if (! is_array($prefs) || ! array_key_exists($type, $prefs)) {
            return true;
        }

        return (bool) $prefs[$type];
    }

    /**
     * @return list<array{type: string, label: string, description: string, grupo: string, enabled: bool}>
     */
    public static function disponiblesPara(User $user): array
    {
        $esRepresentante = null;
        $items = [];

        foreach (self::definiciones() as $type => $def) {
            if (! $def['visible']($user, $esRepresentante)) {
                continue;
            }

            $items[] = [
                'type' => $type,
                'label' => __('notificaciones.preferencias.'.$type.'.label'),
                'description' => __('notificaciones.preferencias.'.$type.'.description'),
                'grupo' => $def['grupo'],
                'enabled' => self::estaHabilitada($user, $type),
            ];
        }

        return $items;
    }

    /**
     * @return list<string>
     */
    public static function tiposDisponiblesPara(User $user): array
    {
        return array_column(self::disponiblesPara($user), 'type');
    }

    /**
     * @return array<string, array{grupo: string, visible: callable(User, ?bool&): bool}>
     */
    private static function definiciones(): array
    {
        $esRep = function (User $user, ?bool &$cache): bool {
            if ($cache === null) {
                $cache = $user->hasRole(Role::Representante) || $user->estudiantes()->exists();
            }

            return $cache;
        };

        return [
            'preseleccion_recibida' => [
                'grupo' => 'gestion',
                'visible' => fn (User $user): bool => $user->hasRole(Role::Owner)
                    || $user->can(Permission::PreseleccionSolicitudRevisar->value),
            ],
            'pago_reportado' => [
                'grupo' => 'gestion',
                'visible' => fn (User $user): bool => $user->hasRole(Role::Owner)
                    || $user->can(Permission::FinanzasPagoVerificar->value),
            ],
            'soporte_creado' => [
                'grupo' => 'gestion',
                'visible' => fn (User $user): bool => $user->hasRole(Role::Owner)
                    || $user->can(Permission::ComunicacionSoporteUpdate->value),
            ],
            'trabajo_finalizado' => [
                'grupo' => 'gestion',
                'visible' => fn (User $user): bool => $user->hasRole(Role::Owner)
                    || $user->canAny([
                        Permission::UsuariosUsuarioImportar->value,
                        Permission::DocumentosBoletaGenerar->value,
                        Permission::DocumentosOficialGenerar->value,
                        Permission::FinanzasDeudaCreate->value,
                        Permission::FinanzasConciliacionCreate->value,
                        Permission::ComunicacionComunicadoUpdate->value,
                    ]),
            ],
            'cuenta_activada' => [
                'grupo' => 'gestion',
                'visible' => fn (User $user): bool => $user->hasRole(Role::Owner)
                    || $user->can(Permission::UsuariosUsuarioShow->value),
            ],
            'comunicado_publicado' => [
                'grupo' => 'personal',
                'visible' => fn (User $user): bool => true,
            ],
            'boleta_publicada' => [
                'grupo' => 'personal',
                'visible' => $esRep,
            ],
            'deuda_creada' => [
                'grupo' => 'personal',
                'visible' => $esRep,
            ],
        ];
    }
}
