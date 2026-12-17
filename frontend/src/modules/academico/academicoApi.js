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

/**
 * API del módulo Académico (`/academico/*`), inyectada sobre la única `baseApi`
 * de RTK Query.
 */
export const academicoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
} = academicoApi;
