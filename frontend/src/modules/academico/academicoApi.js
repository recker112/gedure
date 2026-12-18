import { baseApi } from "../../store/services/baseApi";
import { getPeriodos } from "./api/periodos/getPeriodos";
import { getPeriodo } from "./api/periodos/getPeriodo";
import { createPeriodo } from "./api/periodos/createPeriodo";
import { updatePeriodo } from "./api/periodos/updatePeriodo";
import { deletePeriodo } from "./api/periodos/deletePeriodo";
import { activarPeriodo } from "./api/periodos/activarPeriodo";
import { cerrarPeriodo } from "./api/periodos/cerrarPeriodo";
import { updateLapso } from "./api/periodos/updateLapso";
import { activarLapso } from "./api/periodos/activarLapso";
import { abrirCargaLapso } from "./api/periodos/abrirCargaLapso";
import { cerrarCargaLapso } from "./api/periodos/cerrarCargaLapso";
import { cerrarLapso } from "./api/periodos/cerrarLapso";
import { copiarSeccionesPeriodo } from "./api/periodos/copiarSeccionesPeriodo";
import { getTransicionPeriodo } from "./api/periodos/getTransicionPeriodo";
import { ejecutarTransicionPeriodo } from "./api/periodos/ejecutarTransicionPeriodo";
import { getPlanes } from "./api/planes/getPlanes";
import { getPlan } from "./api/planes/getPlan";
import { createPlan } from "./api/planes/createPlan";
import { updatePlan } from "./api/planes/updatePlan";
import { deletePlan } from "./api/planes/deletePlan";
import { createGrado } from "./api/planes/createGrado";
import { crearPlantillaGrados } from "./api/planes/crearPlantillaGrados";
import { updateGrado } from "./api/planes/updateGrado";
import { deleteGrado } from "./api/planes/deleteGrado";
import { syncPensum } from "./api/planes/syncPensum";
import { getMaterias } from "./api/planes/getMaterias";
import { createMateria } from "./api/planes/createMateria";
import { updateMateria } from "./api/planes/updateMateria";
import { deleteMateria } from "./api/planes/deleteMateria";
import { getSecciones } from "./api/secciones/getSecciones";
import { getSeccion } from "./api/secciones/getSeccion";
import { createSeccion } from "./api/secciones/createSeccion";
import { updateSeccion } from "./api/secciones/updateSeccion";
import { deleteSeccion } from "./api/secciones/deleteSeccion";
import { syncAsignaciones } from "./api/secciones/syncAsignaciones";
import { getInscripciones } from "./api/secciones/getInscripciones";
import { createInscripciones } from "./api/secciones/createInscripciones";
import { ordenarListaSeccion } from "./api/secciones/ordenarListaSeccion";
import { updateInscripcion } from "./api/secciones/updateInscripcion";
import { deleteInscripcion } from "./api/secciones/deleteInscripcion";
import { createMateriaPendiente } from "./api/secciones/createMateriaPendiente";
import { updateMateriaPendiente } from "./api/secciones/updateMateriaPendiente";
import { deleteMateriaPendiente } from "./api/secciones/deleteMateriaPendiente";

/**
 * API del módulo Académico (`/academico/*`), inyectada sobre la única `baseApi`
 * de RTK Query.
 */
export const academicoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Periodos y lapsos
    getPeriodos: getPeriodos(builder),
    getPeriodo: getPeriodo(builder),
    createPeriodo: createPeriodo(builder),
    updatePeriodo: updatePeriodo(builder),
    deletePeriodo: deletePeriodo(builder),
    activarPeriodo: activarPeriodo(builder),
    cerrarPeriodo: cerrarPeriodo(builder),
    updateLapso: updateLapso(builder),
    activarLapso: activarLapso(builder),
    abrirCargaLapso: abrirCargaLapso(builder),
    cerrarCargaLapso: cerrarCargaLapso(builder),
    cerrarLapso: cerrarLapso(builder),
    copiarSeccionesPeriodo: copiarSeccionesPeriodo(builder),
    getTransicionPeriodo: getTransicionPeriodo(builder),
    ejecutarTransicionPeriodo: ejecutarTransicionPeriodo(builder),
    // Planes, grados, pensum y materias
    getPlanes: getPlanes(builder),
    getPlan: getPlan(builder),
    createPlan: createPlan(builder),
    updatePlan: updatePlan(builder),
    deletePlan: deletePlan(builder),
    createGrado: createGrado(builder),
    crearPlantillaGrados: crearPlantillaGrados(builder),
    updateGrado: updateGrado(builder),
    deleteGrado: deleteGrado(builder),
    syncPensum: syncPensum(builder),
    getMaterias: getMaterias(builder),
    createMateria: createMateria(builder),
    updateMateria: updateMateria(builder),
    deleteMateria: deleteMateria(builder),
    // Secciones, asignaciones, inscripciones y materias pendientes
    getSecciones: getSecciones(builder),
    getSeccion: getSeccion(builder),
    createSeccion: createSeccion(builder),
    updateSeccion: updateSeccion(builder),
    deleteSeccion: deleteSeccion(builder),
    syncAsignaciones: syncAsignaciones(builder),
    getInscripciones: getInscripciones(builder),
    createInscripciones: createInscripciones(builder),
    ordenarListaSeccion: ordenarListaSeccion(builder),
    updateInscripcion: updateInscripcion(builder),
    deleteInscripcion: deleteInscripcion(builder),
    createMateriaPendiente: createMateriaPendiente(builder),
    updateMateriaPendiente: updateMateriaPendiente(builder),
    deleteMateriaPendiente: deleteMateriaPendiente(builder),
  }),
});

export const {
  useGetPeriodosQuery,
  useGetPeriodoQuery,
  useCreatePeriodoMutation,
  useUpdatePeriodoMutation,
  useDeletePeriodoMutation,
  useActivarPeriodoMutation,
  useCerrarPeriodoMutation,
  useUpdateLapsoMutation,
  useActivarLapsoMutation,
  useAbrirCargaLapsoMutation,
  useCerrarCargaLapsoMutation,
  useCerrarLapsoMutation,
  useCopiarSeccionesPeriodoMutation,
  useGetTransicionPeriodoQuery,
  useEjecutarTransicionPeriodoMutation,
  useGetPlanesQuery,
  useGetPlanQuery,
  useCreatePlanMutation,
  useUpdatePlanMutation,
  useDeletePlanMutation,
  useCreateGradoMutation,
  useCrearPlantillaGradosMutation,
  useUpdateGradoMutation,
  useDeleteGradoMutation,
  useSyncPensumMutation,
  useGetMateriasQuery,
  useCreateMateriaMutation,
  useUpdateMateriaMutation,
  useDeleteMateriaMutation,
  useGetSeccionesQuery,
  useGetSeccionQuery,
  useCreateSeccionMutation,
  useUpdateSeccionMutation,
  useDeleteSeccionMutation,
  useSyncAsignacionesMutation,
  useGetInscripcionesQuery,
  useCreateInscripcionesMutation,
  useOrdenarListaSeccionMutation,
  useUpdateInscripcionMutation,
  useDeleteInscripcionMutation,
  useCreateMateriaPendienteMutation,
  useUpdateMateriaPendienteMutation,
  useDeleteMateriaPendienteMutation,
} = academicoApi;
