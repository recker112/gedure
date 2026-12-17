import { useGetPermisosQuery, useGetRolesQuery } from "../usuariosApi";

/**
 * Catálogo de roles y permisos para la pantalla `/gedure/usuarios`.
 * Solo se invoca dentro de este módulo (ambos endpoints requieren
 * `usuarios.usuario.show`).
 */
export function useAccessCatalog() {
  const rolesQuery = useGetRolesQuery();
  const permisosQuery = useGetPermisosQuery();

  const roles = rolesQuery.data ?? [];
  const rolesByName = Object.fromEntries(roles.map((role) => [role.name, role]));

  return {
    roles,
    rolesByName,
    permisos: permisosQuery.data ?? { groups: [], byModule: {}, all: [] },
    isLoading: rolesQuery.isLoading || permisosQuery.isLoading,
    isError: rolesQuery.isError || permisosQuery.isError,
    refetch: () => {
      rolesQuery.refetch();
      permisosQuery.refetch();
    },
  };
}
