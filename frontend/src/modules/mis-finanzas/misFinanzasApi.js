import { baseApi } from "../../store/services/baseApi";
import { getMiResumenFinanzas } from "./api/getMiResumenFinanzas";
import { getMisDeudas } from "./api/getMisDeudas";
import { pagarMiDeuda } from "./api/pagarMiDeuda";
import { getMisMovimientos } from "./api/getMisMovimientos";
import { buscarDestinatarioTransferencia } from "./api/buscarDestinatarioTransferencia";
import { transferirMiSaldo } from "./api/transferirMiSaldo";
import { getMisCuentasBancarias } from "./api/getMisCuentasBancarias";
import { getMisPagos } from "./api/getMisPagos";
import { reportarMiPago } from "./api/reportarMiPago";
import { descargarMiComprobante } from "./api/descargarMiComprobante";
import { cancelarMiPago } from "./api/cancelarMiPago";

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
    getMisCuentasBancarias: getMisCuentasBancarias(builder),
    getMisPagos: getMisPagos(builder),
    reportarMiPago: reportarMiPago(builder),
    descargarMiComprobante: descargarMiComprobante(builder),
    cancelarMiPago: cancelarMiPago(builder),
  }),
});

export const {
  useGetMiResumenFinanzasQuery,
  useGetMisDeudasQuery,
  usePagarMiDeudaMutation,
  useGetMisMovimientosQuery,
  useLazyBuscarDestinatarioTransferenciaQuery,
  useTransferirMiSaldoMutation,
  useGetMisCuentasBancariasQuery,
  useGetMisPagosQuery,
  useReportarMiPagoMutation,
  useDescargarMiComprobanteMutation,
  useCancelarMiPagoMutation,
} = misFinanzasApi;
