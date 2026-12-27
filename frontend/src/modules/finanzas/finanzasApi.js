import { baseApi } from "../../store/services/baseApi";
import { getConfiguracion } from "./api/configuracion/getConfiguracion";
import { updateConfiguracion } from "./api/configuracion/updateConfiguracion";
import { getTasas } from "./api/tasas/getTasas";
import { storeTasa } from "./api/tasas/storeTasa";
import { sincronizarTasa } from "./api/tasas/sincronizarTasa";
import { getConceptos } from "./api/conceptos/getConceptos";
import { storeConcepto } from "./api/conceptos/storeConcepto";
import { updateConcepto } from "./api/conceptos/updateConcepto";
import { getResumenFinanzas } from "./api/deudas/getResumenFinanzas";
import { getDeudas } from "./api/deudas/getDeudas";
import { getDeudasPorEstudiante } from "./api/deudas/getDeudasPorEstudiante";
import { getDeuda } from "./api/deudas/getDeuda";
import { getRepresentantesDeuda } from "./api/deudas/getRepresentantesDeuda";
import { storeDeuda } from "./api/deudas/storeDeuda";
import { abonarDeuda } from "./api/deudas/abonarDeuda";
import { exonerarDeuda } from "./api/deudas/exonerarDeuda";
import { anularDeuda } from "./api/deudas/anularDeuda";
import { getLotesDeuda } from "./api/lotes/getLotesDeuda";
import { getLoteDeuda } from "./api/lotes/getLoteDeuda";
import { previsualizarLoteDeuda } from "./api/lotes/previsualizarLoteDeuda";
import { storeLoteDeuda } from "./api/lotes/storeLoteDeuda";
import { getMonederos } from "./api/monederos/getMonederos";
import { getMonederoDetalle } from "./api/monederos/getMonederoDetalle";
import { ajustarMonedero } from "./api/monederos/ajustarMonedero";
import { transferirMonedero } from "./api/monederos/transferirMonedero";
import { getMorosidad } from "./api/morosidad/getMorosidad";
import { storeExencion } from "./api/morosidad/storeExencion";
import { destroyExencion } from "./api/morosidad/destroyExencion";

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
    getResumenFinanzas: getResumenFinanzas(builder),
    getDeudas: getDeudas(builder),
    getDeudasPorEstudiante: getDeudasPorEstudiante(builder),
    getDeuda: getDeuda(builder),
    getRepresentantesDeuda: getRepresentantesDeuda(builder),
    storeDeuda: storeDeuda(builder),
    abonarDeuda: abonarDeuda(builder),
    exonerarDeuda: exonerarDeuda(builder),
    anularDeuda: anularDeuda(builder),
    getLotesDeuda: getLotesDeuda(builder),
    getLoteDeuda: getLoteDeuda(builder),
    previsualizarLoteDeuda: previsualizarLoteDeuda(builder),
    storeLoteDeuda: storeLoteDeuda(builder),
    getMonederos: getMonederos(builder),
    getMonederoDetalle: getMonederoDetalle(builder),
    ajustarMonedero: ajustarMonedero(builder),
    transferirMonedero: transferirMonedero(builder),
    getMorosidad: getMorosidad(builder),
    storeExencion: storeExencion(builder),
    destroyExencion: destroyExencion(builder),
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
  useGetResumenFinanzasQuery,
  useGetDeudasQuery,
  useGetDeudasPorEstudianteQuery,
  useGetDeudaQuery,
  useGetRepresentantesDeudaQuery,
  useStoreDeudaMutation,
  useAbonarDeudaMutation,
  useExonerarDeudaMutation,
  useAnularDeudaMutation,
  useGetLotesDeudaQuery,
  useGetLoteDeudaQuery,
  usePrevisualizarLoteDeudaMutation,
  useStoreLoteDeudaMutation,
  useGetMonederosQuery,
  useGetMonederoDetalleQuery,
  useAjustarMonederoMutation,
  useTransferirMonederoMutation,
  useGetMorosidadQuery,
  useStoreExencionMutation,
  useDestroyExencionMutation,
} = finanzasApi;
