import { baseApi } from "../../store/services/baseApi";
import { getPanelNotas } from "./api/carga/getPanelNotas";
import { getPlanillaLapso } from "./api/carga/getPlanillaLapso";
import { saveNotasLapso } from "./api/carga/saveNotasLapso";
import { corregirNotaLapso } from "./api/carga/corregirNotaLapso";
import { corregirNotaEnPlanilla } from "./api/carga/corregirNotaEnPlanilla";
import { getHistorialNotas } from "./api/carga/getHistorialNotas";

/**
 * API del módulo Notas (`/notas/*`), inyectada sobre la única `baseApi`
 * de RTK Query.
 */
export const notasApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Hub y carga de lapso
    getPanelNotas: getPanelNotas(builder),
    getPlanillaLapso: getPlanillaLapso(builder),
    saveNotasLapso: saveNotasLapso(builder),
    corregirNotaLapso: corregirNotaLapso(builder),
    corregirNotaEnPlanilla: corregirNotaEnPlanilla(builder),
    getHistorialNotas: getHistorialNotas(builder),
  }),
});

export const {
  useGetPanelNotasQuery,
  useGetPlanillaLapsoQuery,
  useSaveNotasLapsoMutation,
  useCorregirNotaLapsoMutation,
  useCorregirNotaEnPlanillaMutation,
  useGetHistorialNotasInfiniteQuery,
} = notasApi;
