import { baseApi } from "../../store/services/baseApi";
import { getPlantel } from "./api/plantel/getPlantel";
import { updatePlantel } from "./api/plantel/updatePlantel";
import { getEscudoPlantel } from "./api/plantel/getEscudoPlantel";
import { subirEscudoPlantel } from "./api/plantel/subirEscudoPlantel";
import { restaurarEscudoPlantel } from "./api/plantel/restaurarEscudoPlantel";
import { getPlantillas } from "./api/plantillas/getPlantillas";
import { subirPlantillaArchivo } from "./api/plantillas/subirPlantillaArchivo";
import { restaurarPlantillaBase } from "./api/plantillas/restaurarPlantillaBase";
import { descargarPlantilla } from "./api/plantillas/descargarPlantilla";
import { getBoletasSeccion } from "./api/boletas/getBoletasSeccion";
import { getBoletaLote } from "./api/boletas/getBoletaLote";
import { encolarLoteSeccion } from "./api/boletas/encolarLoteSeccion";
import { encolarLotesPeriodo } from "./api/boletas/encolarLotesPeriodo";
import { generarBoletaIndividual } from "./api/boletas/generarBoletaIndividual";
import {
  despublicarBoleta,
  despublicarBoletasPeriodo,
  despublicarBoletasSeccion,
  publicarBoleta,
  publicarBoletasPeriodo,
  publicarBoletasSeccion,
} from "./api/boletas/publicarBoletas";
import { descargarBoletaPdf, descargarBoletasZip } from "./api/boletas/descargarBoletas";

/**
 * API del módulo Documentos (`/documentos/*`), inyectada sobre la única
 * `baseApi` de RTK Query.
 */
export const documentosApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Configuración institucional del plantel y escudo
    getPlantel: getPlantel(builder),
    updatePlantel: updatePlantel(builder),
    getEscudoPlantel: getEscudoPlantel(builder),
    subirEscudoPlantel: subirEscudoPlantel(builder),
    restaurarEscudoPlantel: restaurarEscudoPlantel(builder),
    // Plantillas Word (.docx) oficiales del MPPE
    getPlantillas: getPlantillas(builder),
    subirPlantillaArchivo: subirPlantillaArchivo(builder),
    restaurarPlantillaBase: restaurarPlantillaBase(builder),
    descargarPlantilla: descargarPlantilla(builder),
    // Boletas PDF acumulativas
    getBoletasSeccion: getBoletasSeccion(builder),
    getBoletaLote: getBoletaLote(builder),
    encolarLoteSeccion: encolarLoteSeccion(builder),
    encolarLotesPeriodo: encolarLotesPeriodo(builder),
    generarBoletaIndividual: generarBoletaIndividual(builder),
    publicarBoletasSeccion: publicarBoletasSeccion(builder),
    despublicarBoletasSeccion: despublicarBoletasSeccion(builder),
    publicarBoletasPeriodo: publicarBoletasPeriodo(builder),
    despublicarBoletasPeriodo: despublicarBoletasPeriodo(builder),
    publicarBoleta: publicarBoleta(builder),
    despublicarBoleta: despublicarBoleta(builder),
    descargarBoletaPdf: descargarBoletaPdf(builder),
    descargarBoletasZip: descargarBoletasZip(builder),
  }),
});

export const {
  useGetPlantelQuery,
  useUpdatePlantelMutation,
  useGetEscudoPlantelQuery,
  useSubirEscudoPlantelMutation,
  useRestaurarEscudoPlantelMutation,
  useGetPlantillasQuery,
  useSubirPlantillaArchivoMutation,
  useRestaurarPlantillaBaseMutation,
  useDescargarPlantillaMutation,
  useGetBoletasSeccionQuery,
  useGetBoletaLoteQuery,
  useEncolarLoteSeccionMutation,
  useEncolarLotesPeriodoMutation,
  useGenerarBoletaIndividualMutation,
  usePublicarBoletasSeccionMutation,
  useDespublicarBoletasSeccionMutation,
  usePublicarBoletasPeriodoMutation,
  useDespublicarBoletasPeriodoMutation,
  usePublicarBoletaMutation,
  useDespublicarBoletaMutation,
  useDescargarBoletaPdfMutation,
  useDescargarBoletasZipMutation,
} = documentosApi;
