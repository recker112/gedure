import { baseApi } from "../../store/services/baseApi";
import { getUsuarios } from "./api/queries/getUsuarios";
import { getUsuario } from "./api/queries/getUsuario";
import { getRoles } from "./api/queries/getRoles";
import { getPermisos } from "./api/queries/getPermisos";
import { getActividad } from "./api/queries/getActividad";
import { updateUsuario } from "./api/mutations/updateUsuario";
import { setUsuarioRoles } from "./api/mutations/setUsuarioRoles";
import { setUsuarioPermisos } from "./api/mutations/setUsuarioPermisos";
import { bulkUsuarioRoles } from "./api/mutations/bulkUsuarioRoles";

/**
 * API del módulo Usuarios (`/usuarios`, `/roles`, `/permisos`, `/usuarios/{id}/actividad`),
 * inyectada sobre la única `baseApi` de RTK Query.
 */
export const usuariosApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsuarios: getUsuarios(builder),
    getUsuario: getUsuario(builder),
    getRoles: getRoles(builder),
    getPermisos: getPermisos(builder),
    getActividad: getActividad(builder),
    updateUsuario: updateUsuario(builder),
    setUsuarioRoles: setUsuarioRoles(builder),
    setUsuarioPermisos: setUsuarioPermisos(builder),
    bulkUsuarioRoles: bulkUsuarioRoles(builder),
  }),
});

export const {
  useGetUsuariosQuery,
  useGetUsuarioQuery,
  useGetRolesQuery,
  useGetPermisosQuery,
  useGetActividadInfiniteQuery,
  useUpdateUsuarioMutation,
  useSetUsuarioRolesMutation,
  useSetUsuarioPermisosMutation,
  useBulkUsuarioRolesMutation,
} = usuariosApi;
