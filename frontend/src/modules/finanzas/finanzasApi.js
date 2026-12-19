import { baseApi } from "../../store/services/baseApi";
import { getConfiguracion } from "./api/configuracion/getConfiguracion";
import { updateConfiguracion } from "./api/configuracion/updateConfiguracion";
import { getTasas } from "./api/tasas/getTasas";
import { storeTasa } from "./api/tasas/storeTasa";
import { sincronizarTasa } from "./api/tasas/sincronizarTasa";
import { getConceptos } from "./api/conceptos/getConceptos";
import { storeConcepto } from "./api/conceptos/storeConcepto";
import { updateConcepto } from "./api/conceptos/updateConcepto";

/**
 * API del módulo Finanzas (`/finanzas/*`), inyectada sobre la única `baseApi`
 * de RTK Query.
 */
export const finanzasApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getConfiguracion: getConfiguracion(builder),
    updateConfiguracion: updateConfiguracion(builder),
    getTasas: getTasas(builder),
    storeTasa: storeTasa(builder),
    sincronizarTasa: sincronizarTasa(builder),
    getConceptos: getConceptos(builder),
    storeConcepto: storeConcepto(builder),
    updateConcepto: updateConcepto(builder),
  }),
});

export const {
  useGetConfiguracionQuery,
  useUpdateConfiguracionMutation,
  useGetTasasQuery,
  useStoreTasaMutation,
  useSincronizarTasaMutation,
  useGetConceptosQuery,
  useStoreConceptoMutation,
  useUpdateConceptoMutation,
} = finanzasApi;
