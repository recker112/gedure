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
} = documentosApi;
