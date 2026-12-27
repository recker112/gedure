import { baseApi } from "../../store/services/baseApi";
import { getMiResumenFinanzas } from "./api/getMiResumenFinanzas";
import { getMisDeudas } from "./api/getMisDeudas";
import { pagarMiDeuda } from "./api/pagarMiDeuda";
import { getMisMovimientos } from "./api/getMisMovimientos";
import { buscarDestinatarioTransferencia } from "./api/buscarDestinatarioTransferencia";
import { transferirMiSaldo } from "./api/transferirMiSaldo";

/**
 * API del módulo Mis finanzas (`/mis-finanzas/*`), inyectada sobre la única `baseApi`.
 */
export const misFinanzasApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMiResumenFinanzas: getMiResumenFinanzas(builder),
    getMisDeudas: getMisDeudas(builder),
    pagarMiDeuda: pagarMiDeuda(builder),
    getMisMovimientos: getMisMovimientos(builder),
    buscarDestinatarioTransferencia: buscarDestinatarioTransferencia(builder),
    transferirMiSaldo: transferirMiSaldo(builder),
  }),
});

export const {
  useGetMiResumenFinanzasQuery,
  useGetMisDeudasQuery,
  usePagarMiDeudaMutation,
  useGetMisMovimientosQuery,
  useLazyBuscarDestinatarioTransferenciaQuery,
  useTransferirMiSaldoMutation,
} = misFinanzasApi;
