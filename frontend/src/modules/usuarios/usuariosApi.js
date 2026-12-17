import { baseApi } from "../../store/services/baseApi";
import { getUsuarios } from "./api/queries/getUsuarios";
import { getUsuario } from "./api/queries/getUsuario";
import { getRoles } from "./api/queries/getRoles";
import { getPermisos } from "./api/queries/getPermisos";
import { getActividad } from "./api/queries/getActividad";
import { getEstudiantes } from "./api/queries/getEstudiantes";
import { getEstudiante } from "./api/queries/getEstudiante";
import { getEstudiantesDeUsuario } from "./api/queries/getEstudiantesDeUsuario";
import { getImportaciones } from "./api/queries/getImportaciones";
import { getImportacion } from "./api/queries/getImportacion";
import { getFilasImportacion } from "./api/queries/getFilasImportacion";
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
import { createEstudiante } from "./api/mutations/createEstudiante";
import { updateEstudiante } from "./api/mutations/updateEstudiante";
import { deleteEstudiante } from "./api/mutations/deleteEstudiante";
import { vincularRepresentante } from "./api/mutations/vincularRepresentante";
import { updateVinculo } from "./api/mutations/updateVinculo";
import { desvincularRepresentante } from "./api/mutations/desvincularRepresentante";
import { exportarEstudiantes } from "./api/mutations/exportarEstudiantes";
import { descargarPlantilla } from "./api/mutations/descargarPlantilla";
import { descargarErroresImportacion } from "./api/mutations/descargarErroresImportacion";
import { subirImportacion } from "./api/mutations/subirImportacion";
import { confirmarImportacion } from "./api/mutations/confirmarImportacion";
import { descartarImportacion } from "./api/mutations/descartarImportacion";

/**
 * API del módulo Usuarios (`/usuarios`, `/roles`, `/permisos`, `/estudiantes`,
 * `/usuarios/{id}/actividad`), inyectada sobre la única `baseApi` de RTK Query.
 */
export const usuariosApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsuarios: getUsuarios(builder),
    getUsuario: getUsuario(builder),
    getRoles: getRoles(builder),
    getPermisos: getPermisos(builder),
    getActividad: getActividad(builder),
    getEstudiantes: getEstudiantes(builder),
    getEstudiante: getEstudiante(builder),
    getEstudiantesDeUsuario: getEstudiantesDeUsuario(builder),
    getImportaciones: getImportaciones(builder),
    getImportacion: getImportacion(builder),
    getFilasImportacion: getFilasImportacion(builder),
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
    createEstudiante: createEstudiante(builder),
    updateEstudiante: updateEstudiante(builder),
    deleteEstudiante: deleteEstudiante(builder),
    vincularRepresentante: vincularRepresentante(builder),
    updateVinculo: updateVinculo(builder),
    desvincularRepresentante: desvincularRepresentante(builder),
    exportarEstudiantes: exportarEstudiantes(builder),
    descargarPlantilla: descargarPlantilla(builder),
    descargarErroresImportacion: descargarErroresImportacion(builder),
    subirImportacion: subirImportacion(builder),
    confirmarImportacion: confirmarImportacion(builder),
    descartarImportacion: descartarImportacion(builder),
  }),
});

export const {
  useGetUsuariosQuery,
  useGetUsuarioQuery,
  useGetRolesQuery,
  useGetPermisosQuery,
  useGetActividadInfiniteQuery,
  useGetEstudiantesQuery,
  useGetEstudianteQuery,
  useGetEstudiantesDeUsuarioQuery,
  useGetImportacionesQuery,
  useGetImportacionQuery,
  useGetFilasImportacionQuery,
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
  useCreateEstudianteMutation,
  useUpdateEstudianteMutation,
  useDeleteEstudianteMutation,
  useVincularRepresentanteMutation,
  useUpdateVinculoMutation,
  useDesvincularRepresentanteMutation,
  useExportarEstudiantesMutation,
  useDescargarPlantillaMutation,
  useDescargarErroresImportacionMutation,
  useSubirImportacionMutation,
  useConfirmarImportacionMutation,
  useDescartarImportacionMutation,
} = usuariosApi;
