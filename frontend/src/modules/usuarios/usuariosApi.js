import { baseApi } from "../../store/services/baseApi";
import { getUsuarios } from "./api/queries/getUsuarios";
import { getUsuario } from "./api/queries/getUsuario";
import { getRoles } from "./api/queries/getRoles";
import { getPermisos } from "./api/queries/getPermisos";
import { getActividad } from "./api/queries/getActividad";
import { createUsuario } from "./api/mutations/createUsuario";
import { updateUsuario } from "./api/mutations/updateUsuario";
import { setUsuarioRoles } from "./api/mutations/setUsuarioRoles";
import { setUsuarioPermisos } from "./api/mutations/setUsuarioPermisos";
import { bulkUsuarioRoles } from "./api/mutations/bulkUsuarioRoles";
import { reenviarActivacion } from "./api/mutations/reenviarActivacion";
import { suspenderUsuario } from "./api/mutations/suspenderUsuario";
import { reactivarUsuario } from "./api/mutations/reactivarUsuario";
import { bajaUsuario } from "./api/mutations/bajaUsuario";
import { restaurarUsuario } from "./api/mutations/restaurarUsuario";
import { cerrarSesiones } from "./api/mutations/cerrarSesiones";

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
    createUsuario: createUsuario(builder),
    updateUsuario: updateUsuario(builder),
    setUsuarioRoles: setUsuarioRoles(builder),
    setUsuarioPermisos: setUsuarioPermisos(builder),
    bulkUsuarioRoles: bulkUsuarioRoles(builder),
    reenviarActivacion: reenviarActivacion(builder),
    suspenderUsuario: suspenderUsuario(builder),
    reactivarUsuario: reactivarUsuario(builder),
    bajaUsuario: bajaUsuario(builder),
    restaurarUsuario: restaurarUsuario(builder),
    cerrarSesiones: cerrarSesiones(builder),
  }),
});

export const {
  useGetUsuariosQuery,
  useGetUsuarioQuery,
  useGetRolesQuery,
  useGetPermisosQuery,
  useGetActividadInfiniteQuery,
  useCreateUsuarioMutation,
  useUpdateUsuarioMutation,
  useSetUsuarioRolesMutation,
  useSetUsuarioPermisosMutation,
  useBulkUsuarioRolesMutation,
  useReenviarActivacionMutation,
  useSuspenderUsuarioMutation,
  useReactivarUsuarioMutation,
  useBajaUsuarioMutation,
  useRestaurarUsuarioMutation,
  useCerrarSesionesMutation,
} = usuariosApi;
