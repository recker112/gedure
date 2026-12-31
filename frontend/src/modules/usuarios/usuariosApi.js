import { baseApi } from "../../store/services/baseApi";
import { getUsuarios } from "./api/personas/getUsuarios";
import { getUsuario } from "./api/personas/getUsuario";
import { getActividad } from "./api/personas/getActividad";
import { createUsuario } from "./api/personas/createUsuario";
import { updateUsuario } from "./api/personas/updateUsuario";
import { reenviarActivacion } from "./api/personas/reenviarActivacion";
import { suspenderUsuario } from "./api/personas/suspenderUsuario";
import { reactivarUsuario } from "./api/personas/reactivarUsuario";
import { bajaUsuario } from "./api/personas/bajaUsuario";
import { restaurarUsuario } from "./api/personas/restaurarUsuario";
import { cerrarSesiones } from "./api/personas/cerrarSesiones";
import { getRoles } from "./api/acceso/getRoles";
import { getPermisos } from "./api/acceso/getPermisos";
import { setUsuarioRoles } from "./api/acceso/setUsuarioRoles";
import { setUsuarioPermisos } from "./api/acceso/setUsuarioPermisos";
import { bulkUsuarioRoles } from "./api/acceso/bulkUsuarioRoles";
import { getEstudiantes } from "./api/estudiantes/getEstudiantes";
import { getEstudiante } from "./api/estudiantes/getEstudiante";
import { getEstudiantesDeUsuario } from "./api/estudiantes/getEstudiantesDeUsuario";
import { createEstudiante } from "./api/estudiantes/createEstudiante";
import { updateEstudiante } from "./api/estudiantes/updateEstudiante";
import { deleteEstudiante } from "./api/estudiantes/deleteEstudiante";
import { vincularRepresentante } from "./api/estudiantes/vincularRepresentante";
import { updateVinculo } from "./api/estudiantes/updateVinculo";
import { desvincularRepresentante } from "./api/estudiantes/desvincularRepresentante";
import { exportarEstudiantes } from "./api/estudiantes/exportarEstudiantes";
import { getImportaciones } from "./api/importaciones/getImportaciones";
import { getImportacion } from "./api/importaciones/getImportacion";
import { getFilasImportacion } from "./api/importaciones/getFilasImportacion";
import { descargarPlantilla } from "./api/importaciones/descargarPlantilla";
import { descargarErroresImportacion } from "./api/importaciones/descargarErroresImportacion";
import { subirImportacion } from "./api/importaciones/subirImportacion";
import { confirmarImportacion } from "./api/importaciones/confirmarImportacion";
import { descartarImportacion } from "./api/importaciones/descartarImportacion";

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
    descargarPlantillaImportacion: descargarPlantilla(builder),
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
  useDescargarPlantillaImportacionMutation,
  useDescargarErroresImportacionMutation,
  useSubirImportacionMutation,
  useConfirmarImportacionMutation,
  useDescartarImportacionMutation,
} = usuariosApi;
